import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import * as DocumentPicker from 'expo-document-picker';
import { getDb } from './database';

const FORMAT = 'dairy-farm-backup';
const FORMAT_VERSION = 2;

/** Parents first (cows) so inserts can follow foreign keys; reversed for deletes. */
const TABLES = [
  { name: 'cows', columns: ['id', 'tag_number', 'name', 'breed', 'dob', 'status', 'sire_id', 'dam_id'] },
  { name: 'milk_logs', columns: ['id', 'cow_id', 'date', 'session', 'liters'] },
  {
    name: 'breeding_events',
    columns: ['id', 'cow_id', 'event_type', 'event_date', 'next_check_date', 'dry_off_date', 'expected_calving_date', 'service_fee'],
  },
  {
    name: 'health_records',
    columns: ['id', 'cow_id', 'diagnosis', 'treatment_date', 'medication', 'withdrawal_end_date', 'cost'],
  },
  { name: 'finances', columns: ['id', 'type', 'category', 'amount', 'date', 'notes'] },
  { name: 'buyers', columns: ['id', 'name', 'phone', 'price_per_liter', 'billing_cycle', 'is_active'] },
  {
    name: 'buyer_transactions',
    columns: ['id', 'buyer_id', 'date', 'type', 'liters', 'unit_price', 'total_etb', 'notes'],
  },
] as const;

type Row = Record<string, unknown>;
type TableName = (typeof TABLES)[number]['name'];

export interface Backup {
  format: typeof FORMAT;
  version: number;
  exported_at: string;
  counts: Record<string, number>;
  tables: Record<TableName, Row[]>;
}

/* ------------------------------- export ------------------------------- */

export async function buildBackup(): Promise<Backup> {
  const db = await getDb();
  const tables = {} as Record<TableName, Row[]>;
  const counts: Record<string, number> = {};
  for (const t of TABLES) {
    const rows = await db.getAllAsync<Row>(`SELECT * FROM ${t.name} ORDER BY id`);
    tables[t.name] = rows;
    counts[t.name] = rows.length;
  }
  return { format: FORMAT, version: FORMAT_VERSION, exported_at: new Date().toISOString(), counts, tables };
}

function writeFile(dir: typeof Paths.cache, name: string, text: string): File {
  const file = new File(dir, name);
  if (file.exists) file.delete();
  file.create();
  file.write(text);
  return file;
}

/** Writes one JSON file with every table and opens the share sheet (save to Drive, WhatsApp, email...). */
export async function exportBackup(): Promise<Backup> {
  const backup = await buildBackup();
  const stamp = backup.exported_at.slice(0, 16).replace('T', '-').replace(':', '');
  const file = writeFile(Paths.cache, `dairy-farm-backup-${stamp}.json`, JSON.stringify(backup));

  if (!(await Sharing.isAvailableAsync())) {
    throw new Error('Sharing is not available on this device.');
  }
  await Sharing.shareAsync(file.uri, {
    mimeType: 'application/json',
    dialogTitle: 'Save dairy farm backup',
    UTI: 'public.json',
  });
  return backup;
}

/* ------------------------------- import ------------------------------- */

export function parseBackup(text: string): Backup {
  let raw: any;
  try {
    raw = JSON.parse(text);
  } catch {
    throw new Error('This file is not valid JSON.');
  }
  if (!raw || raw.format !== FORMAT || typeof raw.tables !== 'object' || raw.tables === null) {
    throw new Error('This is not a Dairy Farm backup file.');
  }
  if (typeof raw.version !== 'number' || raw.version > FORMAT_VERSION) {
    throw new Error('This backup was made by a newer version of the app. Update the app first.');
  }
  const tables = {} as Record<TableName, Row[]>;
  const counts: Record<string, number> = {};
  for (const t of TABLES) {
    const rows = raw.tables[t.name] ?? [];
    if (!Array.isArray(rows)) throw new Error(`Backup table "${t.name}" is damaged.`);
    rows.forEach((r: any, i: number) => {
      if (!r || typeof r !== 'object' || typeof r.id !== 'number') {
        throw new Error(`Backup table "${t.name}" has a damaged row (#${i + 1}).`);
      }
    });
    tables[t.name] = rows;
    counts[t.name] = rows.length;
  }
  return { format: FORMAT, version: raw.version, exported_at: String(raw.exported_at ?? ''), counts, tables };
}

/** Lets the user choose a .json file and validates it. Returns null if they cancel. */
export async function pickBackupFile(): Promise<Backup | null> {
  const res = await DocumentPicker.getDocumentAsync({
    type: '*/*', // some Android pickers label .json oddly, so accept anything and validate ourselves
    copyToCacheDirectory: true,
    multiple: false,
  });
  if (res.canceled || !res.assets?.length) return null;
  const text = await new File(res.assets[0].uri).text();
  return parseBackup(text);
}

const nullable = (v: unknown): string | number | null => {
  if (v === undefined || v === null) return null;
  if (typeof v === 'string' || typeof v === 'number') return v;
  throw new Error('Backup contains an unsupported value type.');
};

/**
 * REPLACES all data with the backup, all-or-nothing: if anything is wrong the transaction rolls
 * back and the current data stays untouched. A safety copy of the current data is saved first.
 */
export async function restoreBackup(backup: Backup): Promise<void> {
  // Safety net: keep what was on the phone before restoring.
  const before = await buildBackup();
  writeFile(Paths.document, 'dairy-farm-before-restore.json', JSON.stringify(before));

  const db = await getDb();
  await db.execAsync('PRAGMA foreign_keys = OFF'); // cows reference each other (sire/dam)
  try {
    await db.withTransactionAsync(async () => {
      for (const t of [...TABLES].reverse()) await db.runAsync(`DELETE FROM ${t.name}`);

      for (const t of TABLES) {
        const sql = `INSERT INTO ${t.name} (${t.columns.join(', ')}) VALUES (${t.columns.map(() => '?').join(', ')})`;
        for (const row of backup.tables[t.name]) {
          await db.runAsync(sql, t.columns.map((c) => c === 'service_fee' && row[c] === undefined ? 0 : nullable(row[c])));
        }
      }

      const broken = await db.getAllAsync('PRAGMA foreign_key_check');
      if (broken.length > 0) throw new Error(`Backup has ${broken.length} broken link(s) between records.`);
    });
  } finally {
    await db.execAsync('PRAGMA foreign_keys = ON');
  }
}

/* ------------------------------- info ------------------------------- */

export async function getTableCounts(): Promise<Record<string, number>> {
  const db = await getDb();
  const out: Record<string, number> = {};
  for (const t of TABLES) {
    const r = await db.getFirstAsync<{ n: number }>(`SELECT COUNT(*) AS n FROM ${t.name}`);
    out[t.name] = r?.n ?? 0;
  }
  return out;
}
