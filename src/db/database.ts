import * as SQLite from 'expo-sqlite';
import { aiSchedule, daysBetween } from '../utils/dates';

/* -------------------------------------------------------------------------- */
/*  Types                                                                     */
/* -------------------------------------------------------------------------- */

// Dates are stored as ISO strings: 'YYYY-MM-DD'.
export type CowStatus = 'lactating' | 'dry' | 'heifer' | 'calf' | 'sold' | 'deceased';
export type MilkSession = 'morning' | 'afternoon' | 'evening';
export type BreedingEventType =
  | 'heat'
  | 'insemination'
  | 'pregnancy_check'
  | 'dry_off'
  | 'calving'
  | 'abortion';
export type FinanceType = 'income' | 'expense';
export type BuyerBillingCycle = 'Weekly' | 'Monthly' | 'Flexible';
export type BuyerTransactionType = 'DELIVERY' | 'PAYMENT';

export interface Cow {
  id: number;
  tag_number: string;
  name: string | null;
  breed: string | null;
  dob: string | null;
  status: CowStatus;
  sire_id: number | null;
  dam_id: number | null;
}

export interface MilkLog {
  id: number;
  cow_id: number;
  date: string;
  session: MilkSession;
  liters: number;
}

export interface BreedingEvent {
  id: number;
  cow_id: number;
  event_type: BreedingEventType;
  event_date: string;
  next_check_date: string | null;
  dry_off_date: string | null;
  expected_calving_date: string | null;
  service_fee: number;
}

export interface HealthRecord {
  id: number;
  cow_id: number;
  diagnosis: string;
  treatment_date: string;
  medication: string | null;
  withdrawal_end_date: string | null;
  cost: number;
}

export interface Finance {
  id: number;
  type: FinanceType;
  category: string;
  amount: number;
  date: string;
  notes: string | null;
}

export interface Buyer {
  id: number;
  name: string;
  phone: string;
  price_per_liter: number;
  billing_cycle: BuyerBillingCycle;
  is_active: 0 | 1;
}

export interface BuyerTransaction {
  id: number;
  buyer_id: number;
  date: string;
  type: BuyerTransactionType;
  liters: number;
  unit_price: number;
  total_etb: number;
  notes: string | null;
}

export interface BuyerBalance {
  unpaid_liters: number;
  unpaid_etb: number;
}

export type BuyerWithBalance = Buyer & BuyerBalance;

// Input types: everything except the auto-generated id.
export type NewCow = Omit<Cow, 'id'>;
export type NewMilkLog = Omit<MilkLog, 'id'>;
export type NewBreedingEvent = Omit<BreedingEvent, 'id' | 'service_fee'> & { service_fee?: number };
export type NewHealthRecord = Omit<HealthRecord, 'id'>;
export type NewFinance = Omit<Finance, 'id'>;
export type NewBuyer = Omit<Buyer, 'id'>;
export type NewBuyerTransaction = Omit<BuyerTransaction, 'id'>;

/* -------------------------------------------------------------------------- */
/*  Connection + schema                                                       */
/* -------------------------------------------------------------------------- */

const DB_NAME = 'dairy_farm.db';
const SCHEMA_VERSION = 5;

let dbPromise: Promise<SQLite.SQLiteDatabase> | null = null;

export function getDb(): Promise<SQLite.SQLiteDatabase> {
  if (!dbPromise) dbPromise = SQLite.openDatabaseAsync(DB_NAME);
  return dbPromise;
}

export const settings = {
  async get(key: string): Promise<string | null> {
    const db = await getDb();
    const row = await db.getFirstAsync<{ value: string }>('SELECT value FROM settings WHERE key = ?', [key]);
    return row?.value ?? null;
  },
  async set(key: string, value: string): Promise<void> {
    const db = await getDb();
    await db.runAsync('INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value', [key, value]);
  },
};

/**
 * Call once at app start (before rendering screens that read data).
 * Safe to call repeatedly: every statement is IF NOT EXISTS.
 */
export async function initDatabase(): Promise<void> {
  const db = await getDb();

  await db.execAsync(`
    PRAGMA journal_mode = WAL;
    PRAGMA foreign_keys = ON;

    CREATE TABLE IF NOT EXISTS cows (
      id          INTEGER PRIMARY KEY AUTOINCREMENT,
      tag_number  TEXT NOT NULL UNIQUE,
      name        TEXT,
      breed       TEXT,
      dob         TEXT,
      status      TEXT NOT NULL DEFAULT 'lactating'
                  CHECK (status IN ('lactating','dry','heifer','calf','sold','deceased')),
      sire_id     INTEGER REFERENCES cows(id) ON DELETE SET NULL,
      dam_id      INTEGER REFERENCES cows(id) ON DELETE SET NULL
    );

    CREATE TABLE IF NOT EXISTS milk_logs (
      id       INTEGER PRIMARY KEY AUTOINCREMENT,
      cow_id   INTEGER NOT NULL REFERENCES cows(id) ON DELETE CASCADE,
      date     TEXT NOT NULL,
      session  TEXT NOT NULL CHECK (session IN ('morning','noon','afternoon','evening')),
      liters   REAL NOT NULL CHECK (liters >= 0),
      UNIQUE (cow_id, date, session)
    );

    CREATE TABLE IF NOT EXISTS breeding_events (
      id                     INTEGER PRIMARY KEY AUTOINCREMENT,
      cow_id                 INTEGER NOT NULL REFERENCES cows(id) ON DELETE CASCADE,
      event_type             TEXT NOT NULL
                             CHECK (event_type IN ('heat','insemination','pregnancy_check','dry_off','calving','abortion')),
      event_date             TEXT NOT NULL,
      next_check_date        TEXT,
      dry_off_date           TEXT,
      expected_calving_date  TEXT
    );

    CREATE TABLE IF NOT EXISTS health_records (
      id                   INTEGER PRIMARY KEY AUTOINCREMENT,
      cow_id               INTEGER NOT NULL REFERENCES cows(id) ON DELETE CASCADE,
      diagnosis            TEXT NOT NULL,
      treatment_date       TEXT NOT NULL,
      medication           TEXT,
      withdrawal_end_date  TEXT,
      cost                 REAL NOT NULL DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS finances (
      id        INTEGER PRIMARY KEY AUTOINCREMENT,
      type      TEXT NOT NULL CHECK (type IN ('income','expense')),
      category  TEXT NOT NULL,
      amount    REAL NOT NULL CHECK (amount >= 0),
      date      TEXT NOT NULL,
      notes     TEXT
    );

    CREATE TABLE IF NOT EXISTS buyers (
      id               INTEGER PRIMARY KEY AUTOINCREMENT,
      name             TEXT NOT NULL,
      phone            TEXT NOT NULL DEFAULT '',
      price_per_liter  REAL NOT NULL CHECK (price_per_liter > 0),
      billing_cycle    TEXT NOT NULL CHECK (billing_cycle IN ('Weekly','Monthly','Flexible')),
      is_active        INTEGER NOT NULL DEFAULT 1 CHECK (is_active IN (0,1))
    );

    CREATE TABLE IF NOT EXISTS buyer_transactions (
      id          INTEGER PRIMARY KEY AUTOINCREMENT,
      buyer_id    INTEGER NOT NULL REFERENCES buyers(id) ON DELETE CASCADE,
      date        TEXT NOT NULL,
      type        TEXT NOT NULL CHECK (type IN ('DELIVERY','PAYMENT')),
      liters      REAL NOT NULL DEFAULT 0 CHECK (liters >= 0),
      unit_price  REAL NOT NULL DEFAULT 0 CHECK (unit_price >= 0),
      total_etb   REAL NOT NULL CHECK (total_etb >= 0),
      notes       TEXT
    );

    CREATE TABLE IF NOT EXISTS settings (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_milk_cow_date     ON milk_logs(cow_id, date);
    CREATE INDEX IF NOT EXISTS idx_milk_date         ON milk_logs(date);
    CREATE INDEX IF NOT EXISTS idx_breeding_cow      ON breeding_events(cow_id, event_date);
    CREATE INDEX IF NOT EXISTS idx_breeding_nextchk  ON breeding_events(next_check_date);
    CREATE INDEX IF NOT EXISTS idx_health_cow        ON health_records(cow_id, treatment_date);
    CREATE INDEX IF NOT EXISTS idx_health_withdrawal ON health_records(withdrawal_end_date);
    CREATE INDEX IF NOT EXISTS idx_finance_date      ON finances(date);
    CREATE INDEX IF NOT EXISTS idx_buyer_tx_buyer_date ON buyer_transactions(buyer_id, date, id);
  `);

  // Simple migration hook: bump SCHEMA_VERSION and add `if (version < N)` blocks.
  const row = await db.getFirstAsync<{ user_version: number }>('PRAGMA user_version');
  const version = row?.user_version ?? 0;
  if (version < 4) {
    await db.withTransactionAsync(async () => {
      await db.execAsync(`
        CREATE TABLE milk_logs_migrated (
          id       INTEGER PRIMARY KEY AUTOINCREMENT,
          cow_id   INTEGER NOT NULL REFERENCES cows(id) ON DELETE CASCADE,
          date     TEXT NOT NULL,
          session  TEXT NOT NULL CHECK (session IN ('morning','afternoon','evening')),
          liters   REAL NOT NULL CHECK (liters >= 0),
          UNIQUE (cow_id, date, session)
        );
        INSERT INTO milk_logs_migrated (id, cow_id, date, session, liters)
          SELECT id, cow_id, date, CASE WHEN session = 'noon' THEN 'afternoon' ELSE session END, liters
          FROM milk_logs;
        DROP TABLE milk_logs;
        ALTER TABLE milk_logs_migrated RENAME TO milk_logs;
        CREATE INDEX IF NOT EXISTS idx_milk_cow_date ON milk_logs(cow_id, date);
        CREATE INDEX IF NOT EXISTS idx_milk_date ON milk_logs(date);
      `);
    });
  }
  if (version < 5) {
    await db.withTransactionAsync(async () => {
      await db.runAsync('ALTER TABLE breeding_events ADD COLUMN service_fee REAL NOT NULL DEFAULT 0 CHECK (service_fee >= 0)');
      await db.runAsync("UPDATE finances SET category = 'concentrates' WHERE type = 'expense' AND category = 'Feed'");
      await db.runAsync("UPDATE finances SET category = 'vet_ai' WHERE type = 'expense' AND category = 'Vet'");
      await db.runAsync("UPDATE finances SET category = 'worker_salary' WHERE type = 'expense' AND category = 'Labor'");
      await db.runAsync("UPDATE finances SET category = 'other_expense' WHERE type = 'expense' AND category = 'Other'");
    });
  }
  if (version < SCHEMA_VERSION) {
    await db.execAsync(`PRAGMA user_version = ${SCHEMA_VERSION}`);
  }
}

/* -------------------------------------------------------------------------- */
/*  Generic CRUD factory                                                      */
/* -------------------------------------------------------------------------- */

type Bind = string | number | null;

function createCrud<T extends { id: number }>(
  table: string,
  columns: readonly (keyof Omit<T, 'id'> & string)[],
  orderBy: string,
) {
  const colList = columns.join(', ');
  const placeholders = columns.map(() => '?').join(', ');

  return {
    async create(data: Omit<T, 'id'>): Promise<number> {
      const db = await getDb();
      const values = columns.map((c) => ((data as any)[c] ?? null) as Bind);
      const res = await db.runAsync(
        `INSERT INTO ${table} (${colList}) VALUES (${placeholders})`,
        values,
      );
      return res.lastInsertRowId;
    },

    async getById(id: number): Promise<T | null> {
      const db = await getDb();
      return db.getFirstAsync<T>(`SELECT * FROM ${table} WHERE id = ?`, [id]);
    },

    async getAll(): Promise<T[]> {
      const db = await getDb();
      return db.getAllAsync<T>(`SELECT * FROM ${table} ORDER BY ${orderBy}`);
    },

    /** Partial update: only the fields you pass are changed. */
    async update(id: number, patch: Partial<Omit<T, 'id'>>): Promise<number> {
      const keys = columns.filter((c) => c in patch);
      if (keys.length === 0) return 0;
      const db = await getDb();
      const setClause = keys.map((k) => `${k} = ?`).join(', ');
      const values = keys.map((k) => ((patch as any)[k] ?? null) as Bind);
      const res = await db.runAsync(`UPDATE ${table} SET ${setClause} WHERE id = ?`, [
        ...values,
        id,
      ]);
      return res.changes;
    },

    async remove(id: number): Promise<number> {
      const db = await getDb();
      const res = await db.runAsync(`DELETE FROM ${table} WHERE id = ?`, [id]);
      return res.changes;
    },
  };
}

/* -------------------------------------------------------------------------- */
/*  Cows                                                                      */
/* -------------------------------------------------------------------------- */

const cowCrud = createCrud<Cow>(
  'cows',
  ['tag_number', 'name', 'breed', 'dob', 'status', 'sire_id', 'dam_id'],
  'tag_number',
);

export const cows = {
  ...cowCrud,

  async getByStatus(status: CowStatus): Promise<Cow[]> {
    const db = await getDb();
    return db.getAllAsync<Cow>('SELECT * FROM cows WHERE status = ? ORDER BY tag_number', [status]);
  },

  async getByTag(tag: string): Promise<Cow | null> {
    const db = await getDb();
    return db.getFirstAsync<Cow>('SELECT * FROM cows WHERE tag_number = ?', [tag]);
  },

  /** Cows still on the farm (not sold / deceased). */
  async getActive(): Promise<Cow[]> {
    const db = await getDb();
    return db.getAllAsync<Cow>(
      "SELECT * FROM cows WHERE status NOT IN ('sold','deceased') ORDER BY tag_number",
    );
  },

  async getOffspring(parentId: number): Promise<Cow[]> {
    const db = await getDb();
    return db.getAllAsync<Cow>(
      'SELECT * FROM cows WHERE sire_id = ? OR dam_id = ? ORDER BY dob',
      [parentId, parentId],
    );
  },
};

/* -------------------------------------------------------------------------- */
/*  Milk logs                                                                 */
/* -------------------------------------------------------------------------- */

const milkCrud = createCrud<MilkLog>(
  'milk_logs',
  ['cow_id', 'date', 'session', 'liters'],
  'date DESC, session',
);

export const milkLogs = {
  ...milkCrud,

  /** Insert, or overwrite liters if that cow/date/session already exists. */
  async upsert(data: NewMilkLog): Promise<void> {
    const db = await getDb();
    await db.runAsync(
      `INSERT INTO milk_logs (cow_id, date, session, liters) VALUES (?, ?, ?, ?)
       ON CONFLICT(cow_id, date, session) DO UPDATE SET liters = excluded.liters`,
      [data.cow_id, data.date, data.session, data.liters],
    );
  },

  async getByCow(cowId: number, limit = 60): Promise<MilkLog[]> {
    const db = await getDb();
    return db.getAllAsync<MilkLog>(
      'SELECT * FROM milk_logs WHERE cow_id = ? ORDER BY date DESC, session LIMIT ?',
      [cowId, limit],
    );
  },

  async getByDate(date: string): Promise<MilkLog[]> {
    const db = await getDb();
    return db.getAllAsync<MilkLog>('SELECT * FROM milk_logs WHERE date = ? ORDER BY cow_id, session', [
      date,
    ]);
  },

  async getTotalForDate(date: string): Promise<number> {
    const db = await getDb();
    const row = await db.getFirstAsync<{ total: number | null }>(
      'SELECT SUM(liters) AS total FROM milk_logs WHERE date = ?',
      [date],
    );
    return row?.total ?? 0;
  },

  async getTotalForDateRange(from: string, to: string): Promise<number> {
    const db = await getDb();
    const row = await db.getFirstAsync<{ total: number | null }>(
      'SELECT SUM(liters) AS total FROM milk_logs WHERE date BETWEEN ? AND ?',
      [from, to],
    );
    return row?.total ?? 0;
  },

  /** Daily herd totals between two dates (inclusive) - handy for charts. */
  async getDailyTotals(from: string, to: string): Promise<{ date: string; total: number }[]> {
    const db = await getDb();
    return db.getAllAsync<{ date: string; total: number }>(
      `SELECT date, SUM(liters) AS total FROM milk_logs
       WHERE date BETWEEN ? AND ? GROUP BY date ORDER BY date`,
      [from, to],
    );
  },
};

/* -------------------------------------------------------------------------- */
/*  Breeding events                                                           */
/* -------------------------------------------------------------------------- */

/**
 * AI / mating events always get their schedule calculated here (+21 / +223 / +283 days),
 * so the dates are correct no matter which screen or import saved the event.
 */
function withAiSchedule<T extends Omit<BreedingEvent, 'id' | 'service_fee'> & { service_fee?: number }>(data: T): T {
  if (data.event_type !== 'insemination') return data;
  return { ...data, ...aiSchedule(data.event_date) };
}

const breedingCrud = createCrud<BreedingEvent>(
  'breeding_events',
  [
    'cow_id',
    'event_type',
    'event_date',
    'next_check_date',
    'dry_off_date',
    'expected_calving_date',
    'service_fee',
  ],
  'event_date DESC',
);

export const breedingEvents = {
  ...breedingCrud,

  async create(data: NewBreedingEvent): Promise<number> {
    const event = withAiSchedule(data);
    const db = await getDb();
    let id = 0;
    await db.withTransactionAsync(async () => {
      const inserted = await db.runAsync(
        `INSERT INTO breeding_events (cow_id, event_type, event_date, next_check_date, dry_off_date, expected_calving_date, service_fee)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [event.cow_id, event.event_type, event.event_date, event.next_check_date, event.dry_off_date, event.expected_calving_date, event.service_fee ?? 0],
      );
      id = inserted.lastInsertRowId;
      if ((event.service_fee ?? 0) > 0) {
        await db.runAsync(
          `INSERT INTO finances (type, category, amount, date, notes) VALUES ('expense', 'vet_ai', ?, ?, ?)`,
          [event.service_fee ?? 0, event.event_date, `AI/service fee for ${event.event_type}`],
        );
      }
    });
    return id;
  },

  /** Re-calculates the AI schedule if the event is (or becomes) an AI / mating event. */
  async update(id: number, patch: Partial<NewBreedingEvent>): Promise<number> {
    const existing = await breedingCrud.getById(id);
    if (!existing) return 0;
    return breedingCrud.update(id, withAiSchedule({ ...existing, ...patch }));
  },

  async getByCow(cowId: number): Promise<BreedingEvent[]> {
    const db = await getDb();
    return db.getAllAsync<BreedingEvent>(
      'SELECT * FROM breeding_events WHERE cow_id = ? ORDER BY event_date DESC',
      [cowId],
    );
  },

  /** Events whose next_check_date falls within the next `days` days (incl. overdue). */
  async getUpcomingChecks(today: string, untilDate: string): Promise<BreedingEvent[]> {
    const db = await getDb();
    return db.getAllAsync<BreedingEvent>(
      `SELECT * FROM breeding_events
       WHERE next_check_date IS NOT NULL AND next_check_date <= ?
       ORDER BY next_check_date`,
      [untilDate],
    );
  },

  async getUpcomingCalvings(fromDate: string, untilDate: string): Promise<BreedingEvent[]> {
    const db = await getDb();
    return db.getAllAsync<BreedingEvent>(
      `SELECT * FROM breeding_events
       WHERE expected_calving_date BETWEEN ? AND ?
       ORDER BY expected_calving_date`,
      [fromDate, untilDate],
    );
  },

  async getUpcomingDryOffs(fromDate: string, untilDate: string): Promise<BreedingEvent[]> {
    const db = await getDb();
    return db.getAllAsync<BreedingEvent>(
      `SELECT * FROM breeding_events
       WHERE dry_off_date BETWEEN ? AND ?
       ORDER BY dry_off_date`,
      [fromDate, untilDate],
    );
  },
};

/* -------------------------------------------------------------------------- */
/*  Health records                                                            */
/* -------------------------------------------------------------------------- */

const healthCrud = createCrud<HealthRecord>(
  'health_records',
  ['cow_id', 'diagnosis', 'treatment_date', 'medication', 'withdrawal_end_date', 'cost'],
  'treatment_date DESC',
);

export const healthRecords = {
  ...healthCrud,

  async create(data: NewHealthRecord): Promise<number> {
    const db = await getDb();
    let id = 0;
    await db.withTransactionAsync(async () => {
      const inserted = await db.runAsync(
        `INSERT INTO health_records (cow_id, diagnosis, treatment_date, medication, withdrawal_end_date, cost) VALUES (?, ?, ?, ?, ?, ?)`,
        [data.cow_id, data.diagnosis, data.treatment_date, data.medication, data.withdrawal_end_date, data.cost],
      );
      id = inserted.lastInsertRowId;
      if (data.cost > 0) {
        await db.runAsync(
          `INSERT INTO finances (type, category, amount, date, notes) VALUES ('expense', 'vet_ai', ?, ?, ?)`,
          [data.cost, data.treatment_date, `Health treatment: ${data.diagnosis}`],
        );
      }
    });
    return id;
  },

  async getByCow(cowId: number): Promise<HealthRecord[]> {
    const db = await getDb();
    return db.getAllAsync<HealthRecord>(
      'SELECT * FROM health_records WHERE cow_id = ? ORDER BY treatment_date DESC',
      [cowId],
    );
  },

  /** Cows whose milk must be withheld as of `today` (withdrawal period not yet over). */
  async getActiveWithdrawals(today: string): Promise<HealthRecord[]> {
    const db = await getDb();
    return db.getAllAsync<HealthRecord>(
      `SELECT * FROM health_records
       WHERE withdrawal_end_date IS NOT NULL AND withdrawal_end_date >= ?
       ORDER BY withdrawal_end_date`,
      [today],
    );
  },

  async isInWithdrawal(cowId: number, today: string): Promise<boolean> {
    const db = await getDb();
    const row = await db.getFirstAsync<{ n: number }>(
      `SELECT COUNT(*) AS n FROM health_records
       WHERE cow_id = ? AND withdrawal_end_date IS NOT NULL AND withdrawal_end_date >= ?`,
      [cowId, today],
    );
    return (row?.n ?? 0) > 0;
  },
};

/* -------------------------------------------------------------------------- */
/*  Finances                                                                  */
/* -------------------------------------------------------------------------- */

const financeCrud = createCrud<Finance>(
  'finances',
  ['type', 'category', 'amount', 'date', 'notes'],
  'date DESC',
);

export const finances = {
  ...financeCrud,

  async getByDateRange(from: string, to: string): Promise<Finance[]> {
    const db = await getDb();
    return db.getAllAsync<Finance>(
      'SELECT * FROM finances WHERE date BETWEEN ? AND ? ORDER BY date DESC',
      [from, to],
    );
  },

  async getSummary(
    from: string,
    to: string,
  ): Promise<{ income: number; expense: number; net: number }> {
    const db = await getDb();
    const row = await db.getFirstAsync<{ income: number | null; expense: number | null }>(
      `SELECT
         SUM(CASE WHEN type = 'income'  THEN amount ELSE 0 END) AS income,
         SUM(CASE WHEN type = 'expense' THEN amount ELSE 0 END) AS expense
       FROM finances WHERE date BETWEEN ? AND ?`,
      [from, to],
    );
    const income = row?.income ?? 0;
    const expense = row?.expense ?? 0;
    return { income, expense, net: income - expense };
  },

  async getTotalsByCategory(
    type: FinanceType,
    from: string,
    to: string,
  ): Promise<{ category: string; total: number }[]> {
    const db = await getDb();
    return db.getAllAsync<{ category: string; total: number }>(
      `SELECT category, SUM(amount) AS total FROM finances
       WHERE type = ? AND date BETWEEN ? AND ?
       GROUP BY category ORDER BY total DESC`,
      [type, from, to],
    );
  },
};

export interface FarmReportCow {
  cowId: number;
  tagNumber: string;
  name: string | null;
  totalLiters: number;
  averageDailyLiters: number;
}

export interface FarmReportData {
  startDate: string;
  endDate: string;
  days: number;
  production: {
    totalLiters: number;
    averagePerDay: number;
    lactatingCowCount: number;
    averagePerLactatingCowPerDay: number;
    sessions: { morning: number; afternoon: number; evening: number };
  };
  accountability: { harvestedLiters: number; deliveredLiters: number; remainingLiters: number };
  finance: {
    buyerDeliveryRevenue: number;
    cashMilkSales: number;
    totalRevenue: number;
    buyerPayments: number;
    actualCashCollected: number;
    totalExpenses: number;
    netProfit: number;
    productionCostPerLiter: number;
    expensesByCategory: { category: string; total: number }[];
  };
  ranking: { top: FarmReportCow[]; bottom: FarmReportCow[] };
  herd: { inseminations: number; calvings: number; healthTreatments: number };
}

/** Build an offline farm report from the local SQLite records for an inclusive date range. */
export async function getFarmReportData(startDate: string, endDate: string): Promise<FarmReportData> {
  if (startDate > endDate) throw new Error('The report start date must be before the end date.');
  const db = await getDb();
  const days = Math.max(1, daysBetween(startDate, endDate) + 1);
  const [milk, sessionRows, buyerRows, cashSalesRow, buyerPaymentsRow, expenseRows, cowRows, eventRow, healthRow] = await Promise.all([
    db.getFirstAsync<{ total: number | null }>(
      'SELECT COALESCE(SUM(liters), 0) AS total FROM milk_logs WHERE date BETWEEN ? AND ?',
      [startDate, endDate],
    ),
    db.getAllAsync<{ session: string; total: number }>(
      `SELECT CASE WHEN session = 'morning' THEN 'morning'
                   WHEN session IN ('afternoon', 'noon') THEN 'afternoon'
                   ELSE 'evening' END AS session,
              COALESCE(SUM(liters), 0) AS total
       FROM milk_logs WHERE date BETWEEN ? AND ? GROUP BY session`,
      [startDate, endDate],
    ),
    db.getFirstAsync<{ liters: number | null; revenue: number | null }>(
      `SELECT COALESCE(SUM(CASE WHEN type = 'DELIVERY' THEN liters ELSE 0 END), 0) AS liters,
              COALESCE(SUM(CASE WHEN type = 'DELIVERY' THEN total_etb ELSE 0 END), 0) AS revenue
       FROM buyer_transactions WHERE date BETWEEN ? AND ?`,
      [startDate, endDate],
    ),
    db.getFirstAsync<{ total: number | null }>(
      `SELECT COALESCE(SUM(amount), 0) AS total FROM finances
       WHERE type = 'income' AND lower(trim(category)) = 'milk sales'
         AND (notes IS NULL OR notes NOT LIKE 'Regular buyer payment:%')
         AND date BETWEEN ? AND ?`,
      [startDate, endDate],
    ),
    db.getFirstAsync<{ total: number | null }>(
      `SELECT COALESCE(SUM(total_etb), 0) AS total FROM buyer_transactions
       WHERE type = 'PAYMENT' AND date BETWEEN ? AND ?`,
      [startDate, endDate],
    ),
    db.getAllAsync<{ category: string; total: number }>(
      `SELECT category, COALESCE(SUM(amount), 0) AS total FROM finances
       WHERE type = 'expense' AND date BETWEEN ? AND ? GROUP BY category ORDER BY total DESC`,
      [startDate, endDate],
    ),
    db.getAllAsync<{ cow_id: number; tag_number: string; name: string | null; liters: number }>(
      `SELECT c.id AS cow_id, c.tag_number, c.name, COALESCE(SUM(m.liters), 0) AS liters
       FROM cows c LEFT JOIN milk_logs m ON m.cow_id = c.id AND m.date BETWEEN ? AND ?
       WHERE c.status = 'lactating' GROUP BY c.id ORDER BY liters DESC, c.tag_number`,
      [startDate, endDate],
    ),
    db.getFirstAsync<{ inseminations: number | null; calvings: number | null }>(
      `SELECT SUM(CASE WHEN event_type = 'insemination' THEN 1 ELSE 0 END) AS inseminations,
              SUM(CASE WHEN event_type = 'calving' THEN 1 ELSE 0 END) AS calvings
       FROM breeding_events WHERE event_date BETWEEN ? AND ?`,
      [startDate, endDate],
    ),
    db.getFirstAsync<{ total: number | null }>(
      'SELECT COUNT(*) AS total FROM health_records WHERE treatment_date BETWEEN ? AND ?',
      [startDate, endDate],
    ),
  ]);

  const totalLiters = milk?.total ?? 0;
  const lactatingCowCount = cowRows.length;
  const averagePerDay = totalLiters / days;
  const averagePerCowPerDay = lactatingCowCount > 0 ? totalLiters / days / lactatingCowCount : 0;
  const toRankedCow = (cow: (typeof cowRows)[number]): FarmReportCow => ({
    cowId: cow.cow_id,
    tagNumber: cow.tag_number,
    name: cow.name,
    totalLiters: cow.liters,
    averageDailyLiters: cow.liters / days,
  });
  const ranked = cowRows.map(toRankedCow);
  const cashMilkSales = cashSalesRow?.total ?? 0;
  const buyerDeliveryRevenue = buyerRows?.revenue ?? 0;
  const totalExpenses = expenseRows.reduce((sum, item) => sum + item.total, 0);
  const buyerPayments = buyerPaymentsRow?.total ?? 0;

  return {
    startDate,
    endDate,
    days,
    production: {
      totalLiters,
      averagePerDay,
      lactatingCowCount,
      averagePerLactatingCowPerDay: averagePerCowPerDay,
      sessions: sessionRows.reduce((totals, row) => {
        totals[row.session as keyof typeof totals] += row.total;
        return totals;
      }, { morning: 0, afternoon: 0, evening: 0 }),
    },
    accountability: {
      harvestedLiters: totalLiters,
      deliveredLiters: buyerRows?.liters ?? 0,
      remainingLiters: totalLiters - (buyerRows?.liters ?? 0),
    },
    finance: {
      buyerDeliveryRevenue,
      cashMilkSales,
      totalRevenue: buyerDeliveryRevenue + cashMilkSales,
      buyerPayments,
      actualCashCollected: buyerPayments + cashMilkSales,
      totalExpenses,
      netProfit: buyerDeliveryRevenue + cashMilkSales - totalExpenses,
      productionCostPerLiter: totalLiters > 0 ? totalExpenses / totalLiters : 0,
      expensesByCategory: expenseRows,
    },
    ranking: {
      top: [...ranked].sort((a, b) => b.averageDailyLiters - a.averageDailyLiters || a.tagNumber.localeCompare(b.tagNumber)).slice(0, 3),
      bottom: [...ranked].sort((a, b) => a.averageDailyLiters - b.averageDailyLiters || a.tagNumber.localeCompare(b.tagNumber)).slice(0, 3),
    },
    herd: {
      inseminations: eventRow?.inseminations ?? 0,
      calvings: eventRow?.calvings ?? 0,
      healthTreatments: healthRow?.total ?? 0,
    },
  };
}

/* -------------------------------------------------------------------------- */
/*  Regular milk buyers                                                       */
/* -------------------------------------------------------------------------- */

const buyerCrud = createCrud<Buyer>(
  'buyers',
  ['name', 'phone', 'price_per_liter', 'billing_cycle', 'is_active'],
  'is_active DESC, name COLLATE NOCASE',
);

const buyerTransactionCrud = createCrud<BuyerTransaction>(
  'buyer_transactions',
  ['buyer_id', 'date', 'type', 'liters', 'unit_price', 'total_etb', 'notes'],
  'date DESC, id DESC',
);

const toCents = (amount: number) => Math.round((amount + Number.EPSILON) * 100);
const fromCents = (amount: number) => amount / 100;

/** Applies payments to the oldest deliveries first and carries any dated prepayment forward. */
function calculateBuyerBalance(transactions: BuyerTransaction[]): BuyerBalance {
  const deliveries: { unitPrice: number; remainingCents: number }[] = [];
  let creditCents = 0;

  for (const transaction of transactions) {
    if (transaction.type === 'DELIVERY') {
      const deliveredCents = toCents(transaction.total_etb);
      const creditUsed = Math.min(creditCents, deliveredCents);
      creditCents -= creditUsed;
      deliveries.push({
        unitPrice: transaction.unit_price,
        remainingCents: deliveredCents - creditUsed,
      });
      continue;
    }

    let paymentCents = toCents(transaction.total_etb);
    for (const delivery of deliveries) {
      const applied = Math.min(paymentCents, delivery.remainingCents);
      delivery.remainingCents -= applied;
      paymentCents -= applied;
      if (paymentCents === 0) break;
    }
    creditCents += paymentCents;
  }

  const unpaidCents = deliveries.reduce((sum, delivery) => sum + delivery.remainingCents, 0);
  const unpaidLiters = deliveries.reduce(
    (sum, delivery) => sum + (delivery.unitPrice > 0 ? fromCents(delivery.remainingCents) / delivery.unitPrice : 0),
    0,
  );
  return { unpaid_liters: unpaidLiters, unpaid_etb: fromCents(unpaidCents) };
}

export const buyers = {
  create: buyerCrud.create,
  getAll: buyerCrud.getAll,
  update: buyerCrud.update,

  async getAllWithBalances(): Promise<BuyerWithBalance[]> {
    const db = await getDb();
    const [allBuyers, allTransactions] = await Promise.all([
      db.getAllAsync<Buyer>('SELECT * FROM buyers ORDER BY is_active DESC, name COLLATE NOCASE'),
      db.getAllAsync<BuyerTransaction>('SELECT * FROM buyer_transactions ORDER BY date, id'),
    ]);
    const byBuyer = new Map<number, BuyerTransaction[]>();
    for (const transaction of allTransactions) {
      const rows = byBuyer.get(transaction.buyer_id) ?? [];
      rows.push(transaction);
      byBuyer.set(transaction.buyer_id, rows);
    }
    return allBuyers.map((buyer) => ({
      ...buyer,
      ...calculateBuyerBalance(byBuyer.get(buyer.id) ?? []),
    }));
  },

  async getBalance(buyerId: number): Promise<BuyerBalance> {
    const transactions = await buyerTransactions.getForBuyer(buyerId, 'ASC');
    return calculateBuyerBalance(transactions);
  },
};

export const buyerTransactions = {
  async getForBuyer(buyerId: number, order: 'ASC' | 'DESC' = 'DESC'): Promise<BuyerTransaction[]> {
    const db = await getDb();
    return db.getAllAsync<BuyerTransaction>(
      `SELECT * FROM buyer_transactions WHERE buyer_id = ? ORDER BY date ${order}, id ${order}`,
      [buyerId],
    );
  },

  async recordDelivery(input: {
    buyer_id: number;
    date: string;
    liters: number;
    unit_price: number;
    notes?: string | null;
  }): Promise<number> {
    if (!Number.isFinite(input.liters) || input.liters <= 0) throw new Error('Enter liters greater than 0.');
    if (!Number.isFinite(input.unit_price) || input.unit_price <= 0) throw new Error('The buyer price must be greater than 0.');
    const rawTotal = input.liters * input.unit_price;
    if (!Number.isFinite(rawTotal) || rawTotal <= 0) throw new Error('The delivery total is invalid.');
    const total = fromCents(toCents(rawTotal));
    return buyerTransactionCrud.create({
      buyer_id: input.buyer_id,
      date: input.date,
      type: 'DELIVERY',
      liters: input.liters,
      unit_price: input.unit_price,
      total_etb: total,
      notes: input.notes?.trim() || null,
    });
  },

  /** A payment and its profit-ledger income row are committed together. */
  async recordPayment(input: {
    buyer_id: number;
    date: string;
    amount_etb: number;
  }): Promise<number> {
    const amount = fromCents(toCents(input.amount_etb));
    if (!Number.isFinite(amount) || amount <= 0) throw new Error('Enter a payment greater than 0.');

    const db = await getDb();
    let transactionId = 0;
    await db.withTransactionAsync(async () => {
      const buyer = await db.getFirstAsync<{ name: string }>(
        'SELECT name FROM buyers WHERE id = ?',
        [input.buyer_id],
      );
      if (!buyer) throw new Error('This buyer could not be found.');
      const transactions = await db.getAllAsync<BuyerTransaction>(
        'SELECT * FROM buyer_transactions WHERE buyer_id = ? ORDER BY date, id',
        [input.buyer_id],
      );
      const balance = calculateBuyerBalance(transactions);
      if (amount > balance.unpaid_etb + 0.001) {
        throw new Error(`Payment exceeds the unpaid balance of ${balance.unpaid_etb.toFixed(2)} ETB.`);
      }

      const payment = await db.runAsync(
        `INSERT INTO buyer_transactions (buyer_id, date, type, liters, unit_price, total_etb, notes)
         VALUES (?, ?, 'PAYMENT', 0, 0, ?, ?)`,
        [input.buyer_id, input.date, amount, `Payment received from ${buyer.name}`],
      );
      await db.runAsync(
        `INSERT INTO finances (type, category, amount, date, notes)
         VALUES ('income', 'Milk Sales', ?, ?, ?)`,
        [amount, input.date, `Regular buyer payment: ${buyer.name}`],
      );
      transactionId = payment.lastInsertRowId;
    });
    return transactionId;
  },
};
