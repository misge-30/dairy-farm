import { Buyer, BuyerBalance, BuyerTransaction } from '../db/database';

export type AppLanguage = 'en' | 'am' | 'om';
export type BuyerTranslationKey =
  | 'regularBuyers' | 'pricePerLiter' | 'unpaidLiters' | 'unpaidBalance'
  | 'logMilkTaken' | 'receivePayment' | 'shareStatement' | 'addBuyer'
  | 'buyerName' | 'phone' | 'billingCycle' | 'weekly' | 'monthly' | 'flexible'
  | 'saveBuyer' | 'cancel' | 'litersTaken' | 'unitPrice' | 'totalOwed' | 'notes'
  | 'saveDelivery' | 'paymentAmount' | 'payFullBalance' | 'savePayment' | 'back'
  | 'statement' | 'transactionHistory' | 'delivery' | 'payment' | 'milkTaken'
  | 'noTransactions' | 'inactive' | 'deactivate' | 'activate' | 'language'
  | 'allBuyers' | 'noBuyers' | 'totalUnpaidLiters' | 'totalUnpaidBalance' | 'etb'
  | 'home' | 'cows' | 'milk' | 'breeding' | 'health' | 'finance' | 'callBuyer'
  | 'languageName' | 'dairyFarm' | 'milkToday' | 'lactatingCows' | 'milkedToday' | 'openMilkLogger'
  | 'urgentAlerts' | 'nothingUrgent' | 'herd' | 'addCow' | 'searchCow' | 'ledger'
  | 'income' | 'expense' | 'today' | 'thisWeek' | 'thisMonth' | 'weekMilk' | 'monthMilk' | 'dailyAverage' | 'weekly' | 'monthly'
  | 'close' | 'save' | 'date' | 'session' | 'liters' | 'loading' | 'none'
  | 'addTreatment' | 'addEvent' | 'milkHistory' | 'healthLogs' | 'edit' | 'deleteCow'
  | 'unnamed' | 'breed' | 'dateOfBirth' | 'age' | 'lineage' | 'comingUp' | 'noEntries'
  | 'regularBuyerPhoneInvalid' | 'phoneInvalid' | 'all' | 'lactating' | 'dry' | 'heifer' | 'calf' | 'milkWithdrawal' | 'breedUnknown' | 'settings' | 'statementCopied'
  | 'expenseConcentrates' | 'expenseForage' | 'expenseVetAI' | 'expenseWorkerSalary' | 'expenseUtilities' | 'expenseOther'
  | 'last3Months' | 'allTime' | 'whereMoneyGoes' | 'costPerLiter' | 'averageSellingPricePerLiter' | 'netMarginPerLiter' | 'totalLiters' | 'logExpense' | 'spentTotal' | 'percentOfCosts'
  | 'dashboard' | 'logMilk' | 'monthNetProfit' | 'netProfit' | 'actionNeeded' | 'heiferCalf' | 'withhold' | 'noCowsFound' | 'profile' | 'healthAndBreeding' | 'saveAllLogs'
  | 'farmReports' | 'dailyToday' | 'weeklyLast7Days' | 'monthlyLast30Days' | 'customRange' | 'startDate' | 'endDate' | 'selectedDateRange'
  | 'milkProduction' | 'totalMilkLiters' | 'averageMilkPerDay' | 'averagePerLactatingCow' | 'sessionBreakdown' | 'morning' | 'afternoon' | 'evening'
  | 'milkAccountability' | 'harvested' | 'deliveredToBuyers' | 'remainingMilk' | 'financialSummary' | 'totalRevenue' | 'actualCashCollected'
  | 'buyerDeliveryRevenue' | 'cashMilkSales' | 'totalExpenses' | 'productionCostPerLiter' | 'expenseBreakdown'
  | 'topProducers' | 'lowestProducers' | 'averageDaily' | 'herdActivity' | 'inseminations' | 'calvings' | 'healthTreatments'
  | 'shareExport' | 'shareTextSummary' | 'exportPdfReport' | 'applyRange' | 'invalidDateRange' | 'reportExportFailed' | 'shareReportFailed';

export const LANGUAGE_OPTIONS: { value: AppLanguage; label: string }[] = [
  { value: 'en', label: 'English' },
  { value: 'am', label: 'አማርኛ' },
  { value: 'om', label: 'Afaan Oromo' },
];

const translations: Record<AppLanguage, Partial<Record<BuyerTranslationKey, string>>> = {
  en: {
    regularBuyers: 'Regular Buyers', pricePerLiter: 'Price per Liter', unpaidLiters: 'Unpaid Liters',
    unpaidBalance: 'Unpaid Balance', logMilkTaken: 'Log Milk Taken', receivePayment: 'Receive Payment',
    shareStatement: 'Share Statement', addBuyer: '+ Add Buyer', buyerName: 'Buyer name *', phone: 'Phone',
    billingCycle: 'Billing cycle', weekly: 'Weekly', monthly: 'Monthly', flexible: 'Flexible',
    saveBuyer: 'Save Buyer', cancel: 'Cancel', litersTaken: 'Liters taken *', unitPrice: 'ETB per liter',
    totalOwed: 'Total owed', notes: 'Notes', saveDelivery: 'Save Milk Taken', paymentAmount: 'Amount paid (ETB) *',
    payFullBalance: 'Pay Full Balance', savePayment: 'Save Payment', back: '← Buyers', statement: 'Buyer Statement',
    transactionHistory: 'Transaction History', delivery: 'Milk taken', payment: 'Payment', milkTaken: 'Milk taken',
    noTransactions: 'No transactions yet.', inactive: 'Inactive', deactivate: 'Deactivate Buyer', activate: 'Activate Buyer',
    language: 'Statement language', allBuyers: 'All buyers', noBuyers: 'No regular buyers yet.',
    totalUnpaidLiters: 'Total Unpaid Liters', totalUnpaidBalance: 'Total Unpaid Balance', etb: 'ETB',
    home:'Home', cows:'Cows', milk:'Milk', breeding:'Breeding', health:'Health', finance:'Finance', callBuyer:'Call Buyer', languageName:'Language', dairyFarm:'Dairy Farm', milkToday:'Milk Today', lactatingCows:'Lactating cows', milkedToday:'Milked today', openMilkLogger:'Open milk logger', urgentAlerts:'Urgent alerts', nothingUrgent:'Nothing urgent', herd:'Herd', addCow:'Add cow', searchCow:'Search by tag ID or name', ledger:'Ledger', income:'Income', expense:'Expense', today:'Today', thisWeek:'This week', thisMonth:'This month', weekMilk:'This Week', monthMilk:'This Month', dailyAverage:'Daily Average (This Month)', close:'Close', save:'Save', date:'Date', session:'Session', liters:'Liters', loading:'Loading...', none:'None', addTreatment:'Add treatment', addEvent:'Add event', milkHistory:'Milk History', healthLogs:'Health Logs', edit:'Edit', deleteCow:'Delete cow', unnamed:'Unnamed', breed:'Breed', dateOfBirth:'Date of birth', age:'Age', lineage:'Lineage', comingUp:'Coming up', noEntries:'No entries in this period.', regularBuyerPhoneInvalid:'Enter an Ethiopian phone number (09…, 07…, or +251…).', phoneInvalid:'Invalid phone number.', all:'All', lactating:'Lactating', dry:'Dry', heifer:'Heifer', calf:'Calf', milkWithdrawal:'milk withdrawal', breedUnknown:'Breed unknown', settings:'Settings', statementCopied:'Statement copied. You can paste it into a text message.', expenseConcentrates:'Concentrates / Fagulo', expenseForage:'Forage / Hay / Straw', expenseVetAI:'Vet, Drugs & AI', expenseWorkerSalary:'Worker Salary', expenseUtilities:'Water, Power & Supplies', expenseOther:'Other Expenses', last3Months:'Last 3 Months', allTime:'All Time', whereMoneyGoes:'Where Your Money Goes', costPerLiter:'Cost per Liter', averageSellingPricePerLiter:'Average Selling Price per Liter', netMarginPerLiter:'Net Profit per Liter', totalLiters:'Total Liters', logExpense:'Log Expense', spentTotal:'Total costs', percentOfCosts:'of total costs', dashboard:'Dashboard', logMilk:'Log Milk', monthNetProfit:'Month Net Profit', netProfit:'Net Profit', actionNeeded:'Action Needed', heiferCalf:'Heifer / Calf', withhold:'WITHHOLD', noCowsFound:'No cows match your search.', profile:'Profile', healthAndBreeding:'Health & Breeding', saveAllLogs:'Save All Logs',
  },
  am: {
    regularBuyers: 'የዱቤ ደንበኞች', pricePerLiter: 'ዋጋ በሊትር', unpaidLiters: 'ያልተከፈለባቸው ሊትሮች',
    unpaidBalance: 'ያልተከፈለ ቀሪ ሂሳብ', logMilkTaken: 'የወሰዱትን ወተት መዝግብ', receivePayment: 'ክፍያ ተቀበል',
    shareStatement: 'መግለጫ አጋራ', addBuyer: '+ ደንበኛ ጨምር', buyerName: 'የደንበኛ ስም *', phone: 'ስልክ',
    billingCycle: 'የክፍያ ዑደት', weekly: 'በየሳምንቱ', monthly: 'በየወሩ', flexible: 'ተለዋዋጭ',
    saveBuyer: 'ደንበኛ አስቀምጥ', cancel: 'ሰርዝ', litersTaken: 'የወሰዱት ሊትር *', unitPrice: 'በሊትር ዋጋ (ብር)',
    totalOwed: 'ጠቅላላ ዕዳ', notes: 'ማስታወሻ', saveDelivery: 'ወተት መዝግብ', paymentAmount: 'የተከፈለ መጠን (ብር) *',
    payFullBalance: 'ሙሉ ቀሪውን ክፈል', savePayment: 'ክፍያ አስቀምጥ', back: '← ደንበኞች', statement: 'የደንበኛ መግለጫ',
    transactionHistory: 'የግብይት ታሪክ', delivery: 'የወሰዱት ወተት', payment: 'ክፍያ', milkTaken: 'የወሰዱት ወተት',
    noTransactions: 'ግብይት አልተመዘገበም።', inactive: 'ንቁ አይደለም', deactivate: 'ደንበኛውን አቦዝን', activate: 'ደንበኛውን አንቃ',
    language: 'የመግለጫ ቋንቋ', allBuyers: 'ሁሉም ደንበኞች', noBuyers: 'የዱቤ ደንበኞች አልተመዘገቡም።',
    totalUnpaidLiters: 'ጠቅላላ ያልተከፈለባቸው ሊትሮች', totalUnpaidBalance: 'ጠቅላላ ያልተከፈለ ቀሪ ሂሳብ', etb: 'ብር',
    home:'መነሻ', cows:'ላሞች', milk:'ወተት', breeding:'ማዳቀል', health:'ጤና', finance:'ፋይናንስ', callBuyer:'ደንበኛውን ደውል', languageName:'ቋንቋ', dairyFarm:'የወተት እርሻ', milkToday:'የዛሬ ወተት', lactatingCows:'ወተት የሚሰጡ ላሞች', milkedToday:'ዛሬ የታለቡ', openMilkLogger:'የወተት መዝገብ ክፈት', urgentAlerts:'አስቸኳይ ማሳወቂያዎች', nothingUrgent:'አስቸኳይ ነገር የለም', herd:'መንጋ', addCow:'ላም ጨምር', searchCow:'በመለያ ወይም በስም ፈልግ', ledger:'የገንዘብ መዝገብ', income:'ገቢ', expense:'ወጪ', today:'ዛሬ', thisWeek:'በዚህ ሳምንት', thisMonth:'በዚህ ወር', weekMilk:'የዚህ ሳምንት ወተት', monthMilk:'የዚህ ወር ወተት', dailyAverage:'የዕለት አማካይ (በዚህ ወር)', close:'ዝጋ', save:'አስቀምጥ', date:'ቀን', session:'ክፍለ ጊዜ', liters:'ሊትር', loading:'በመጫን ላይ...', none:'የለም', addTreatment:'ህክምና ጨምር', addEvent:'ክስተት ጨምር', milkHistory:'የወተት ታሪክ', healthLogs:'የጤና መዝገቦች', edit:'አርትዕ', deleteCow:'ላም ሰርዝ', unnamed:'ስም የለውም', breed:'ዝርያ', dateOfBirth:'የትውልድ ቀን', age:'ዕድሜ', lineage:'ዘር', comingUp:'ቀጣይ', noEntries:'በዚህ ጊዜ ምንም መዝገብ የለም።', regularBuyerPhoneInvalid:'የኢትዮጵያ ስልክ ቁጥር ያስገቡ (09…, 07…, ወይም +251…).', phoneInvalid:'የስልክ ቁጥሩ ትክክል አይደለም።', all:'ሁሉም', lactating:'ወተት የሚሰጥ', dry:'ደረቅ', heifer:'ጊደር', calf:'ጥጃ', milkWithdrawal:'ወተት መከልከል', breedUnknown:'ዝርያ አይታወቅም', settings:'ቅንብሮች', statementCopied:'መግለጫው ተቀድቷል። ወደ የጽሑፍ መልዕክት ሊለጥፉት ይችላሉ።', expenseConcentrates:'ፋጉሎ እና መኖ', expenseForage:'ድርቆሽ እና ሳር', expenseVetAI:'ህክምና እና AI', expenseWorkerSalary:'የሰራተኛ ደመወዝ', expenseUtilities:'ውሃ፣ መብራት እና እቃ', expenseOther:'ሌሎች ወጪዎች', last3Months:'ያለፉት 3 ወራት', allTime:'ሁሉም ጊዜ', whereMoneyGoes:'ገንዘብዎ የሚወጣበት', costPerLiter:'የሊትር ወጪ', averageSellingPricePerLiter:'አማካይ የሊትር መሸጫ ዋጋ', netMarginPerLiter:'የተጣራ ትርፍ በሊትር', totalLiters:'ጠቅላላ ሊትር', logExpense:'ወጪ መዝግብ', spentTotal:'ጠቅላላ ወጪ', percentOfCosts:'ከጠቅላላ ወጪ', dashboard:'ዳሽቦርድ', logMilk:'ወተት መዝግብ', monthNetProfit:'የወሩ የተጣራ ትርፍ', netProfit:'የተጣራ ትርፍ', actionNeeded:'አስፈላጊ እርምጃ', heiferCalf:'ጊደር / ጥጃ', withhold:'ወተት አትጠቀም', noCowsFound:'ላም አልተገኘም።', profile:'መገለጫ', healthAndBreeding:'ጤና እና ማዳቀል', saveAllLogs:'ሁሉንም መዝገቦች አስቀምጥ',
  },
  om: {
    regularBuyers: 'Maamiltoota Liqii', pricePerLiter: 'Gatii Liitira Tokko', unpaidLiters: 'Liitira Kaffaltiin Hafee',
    unpaidBalance: 'Haftee Kaffaltii', logMilkTaken: 'Aannan Fudhatame Galmeessi', receivePayment: 'Kaffaltii Fudhachuu',
    shareStatement: 'Ibsa Qoodadhu', addBuyer: '+ Maamila Dabali', buyerName: 'Maqaa maamilaa *', phone: 'Bilbila',
    billingCycle: 'Yeroo kaffaltii', weekly: 'Torbanitti', monthly: 'Ji’atti', flexible: 'Jijjiiramaa',
    saveBuyer: 'Maamila Olkaa’i', cancel: 'Dhiisi', litersTaken: 'Liitira fudhatame *', unitPrice: 'Birrii liitira tokkoof',
    totalOwed: 'Waliigala liqii', notes: 'Yaadannoo', saveDelivery: 'Aannan Fudhatame Galmeessi', paymentAmount: 'Hanga kaffalame (ETB) *',
    payFullBalance: 'Haftee Guutuu Kaffali', savePayment: 'Kaffaltii Olkaa’i', back: '← Maamiltoota', statement: 'Ibsa Maamilaa',
    transactionHistory: 'Seenaa Daldalaa', delivery: 'Aannan fudhatame', payment: 'Kaffaltii', milkTaken: 'Aannan fudhatame',
    noTransactions: 'Daldalli hin jiru.', inactive: 'Hin socho’u', deactivate: 'Maamila Dhaabi', activate: 'Maamila Kaasi',
    language: 'Afaan ibsaa', allBuyers: 'Maamiltoota hunda', noBuyers: 'Maamiltoonni liqii hin galmoofne.',
    totalUnpaidLiters: 'Waliigala Liitira Kaffaltiin Hafee', totalUnpaidBalance: 'Waliigala Haftee Kaffaltii', etb: 'ETB',
    home:'Mana', cows:'Sa’a', milk:'Aannan', breeding:'Sanyii', health:'Fayyaa', finance:'Maallaqa', callBuyer:'Maamila Bilbili', languageName:'Afaan', dairyFarm:'Qonna Aannanii', milkToday:'Aannan Har’aa', lactatingCows:'Sa’a aannan kennan', milkedToday:'Har’a raawwatame', openMilkLogger:'Galmee aannanii bani', urgentAlerts:'Akeekkachiisa ariifachiisaa', nothingUrgent:'Wanti ariifachiisaan hin jiru', herd:'Garee sa’aa', addCow:'Sa’a dabali', searchCow:'Lakkoofsa ykn maqaa barbaadi', ledger:'Galmee maallaqaa', income:'Galii', expense:'Baasi', today:'Har’a', thisWeek:'Torban kana', thisMonth:'Ji’a kana', weekMilk:'Aannan Torban Kana', monthMilk:'Aannan Ji’a Kana', dailyAverage:'Giddugaleessa Guyyaa (Ji’a Kana)', close:'Cufi', save:'Olkaa’i', date:'Guyyaa', session:'Yeroo', liters:'Liitira', loading:'Fe’amaa jira...', none:'Homaa', addTreatment:'Yaala dabali', addEvent:'Taatee dabali', milkHistory:'Seenaa aannanii', healthLogs:'Galmee fayyaa', edit:'Gulaali', deleteCow:'Sa’a haqi', unnamed:'Maqaa hin qabu', breed:'Sanyii', dateOfBirth:'Guyyaa dhalootaa', age:'Umurii', lineage:'Hidda dhalootaa', comingUp:'Kan dhufu', noEntries:'Yeroo kana galmeen hin jiru.', regularBuyerPhoneInvalid:'Lakkoofsa bilbilaa Itoophiyaa galchi (09…, 07…, ykn +251…).', phoneInvalid:'Lakkoofsi bilbilaa sirrii miti.', all:'Hunda', lactating:'Aannan kennu', dry:'Aannan dhaabe', heifer:'Sa’a hin deessin', calf:'Jabbii', milkWithdrawal:'Aannan hin fayyadamin', breedUnknown:'Sanyiin hin beekamu', settings:'Qindaa’ina', statementCopied:'Ibsi ni garagalame. Ergaa barreeffamaa keessatti maxxansuu dandeessa.', expenseConcentrates:'Faagulloo fi Nyaata', expenseForage:'Citaa fi Marga', expenseVetAI:'Yaala fi AI', expenseWorkerSalary:'Mindaa Hojjetaa', expenseUtilities:'Bishaan fi Meeshaa', expenseOther:'Baasiiwwan Biroo', last3Months:'Ji’oota 3 Darban', allTime:'Yeroo Hunda', whereMoneyGoes:'Baasii Maallaqni Itti Ba’u', costPerLiter:'Gatii Liitira Tokkoof', averageSellingPricePerLiter:'Gatii Gurgurtaa Giddugaleessaa Liitira Tokkoof', netMarginPerLiter:'Bu’aa Qulqulluu Liitira Tokkoof', totalLiters:'Waliigala Liitira', logExpense:'Baasii Galmeessi', spentTotal:'Waliigala baasii', percentOfCosts:'baasii hunda keessaa', dashboard:'Gabatee', logMilk:'Aannan Galmeessi', monthNetProfit:'Bu’aa Qulqulluu Ji’aa', netProfit:'Bu’aa Qulqulluu', actionNeeded:'Tarkaanfii Barbaachisu', heiferCalf:'Sa’a hin deessin / Jabbii', withhold:'Aannan hin fayyadamin', noCowsFound:'Sa’a barbaadame hin jiru.', profile:'Piroofaayilii', healthAndBreeding:'Fayyaa fi Sanyii', saveAllLogs:'Galmee Hunda Olkaa’i',
  },
};

const farmReportTranslations: Record<AppLanguage, Partial<Record<BuyerTranslationKey, string>>> = {
  en: {
    farmReports:'Farm Reports', dailyToday:'Daily (Today)', weeklyLast7Days:'Weekly (Last 7 Days)', monthlyLast30Days:'Monthly (Last 30 Days)', customRange:'Custom Range', startDate:'Start date', endDate:'End date', selectedDateRange:'Selected date range',
    milkProduction:'Milk Production', totalMilkLiters:'Total milk', averageMilkPerDay:'Average per day', averagePerLactatingCow:'Avg per lactating cow / day', sessionBreakdown:'By session', morning:'Morning', afternoon:'Afternoon', evening:'Evening',
    milkAccountability:'Milk Accountability', harvested:'Harvested', deliveredToBuyers:'Delivered to buyers', remainingMilk:'Home use / calf feed / unaccounted', financialSummary:'Financial Summary', totalRevenue:'Total revenue', actualCashCollected:'Actual cash collected', buyerDeliveryRevenue:'Buyer deliveries', cashMilkSales:'Cash milk sales', totalExpenses:'Total expenses', productionCostPerLiter:'Production cost per liter', expenseBreakdown:'Expenses by category',
    topProducers:'Top producers', lowestProducers:'Lowest producers', averageDaily:'Average daily', herdActivity:'Herd Activity', inseminations:'AI / mating', calvings:'Calvings', healthTreatments:'Health treatments', shareExport:'Share / Export', shareTextSummary:'Share text summary', exportPdfReport:'Export PDF report', applyRange:'Apply range', invalidDateRange:'Enter valid dates. Start date must be on or before end date.', reportExportFailed:'Could not export the report.', shareReportFailed:'Could not share the report.',
  },
  am: {
    farmReports:'የእርሻ ሪፖርቶች', dailyToday:'ዕለታዊ (ዛሬ)', weeklyLast7Days:'ሳምንታዊ (ያለፉት 7 ቀናት)', monthlyLast30Days:'ወርሃዊ (ያለፉት 30 ቀናት)', customRange:'ብጁ የቀን ክልል', startDate:'መጀመሪያ ቀን', endDate:'መጨረሻ ቀን', selectedDateRange:'የተመረጠው የቀን ክልል',
    milkProduction:'የወተት ምርት', totalMilkLiters:'ጠቅላላ ወተት', averageMilkPerDay:'የቀን አማካይ', averagePerLactatingCow:'አማካይ በወተት ላም / በቀን', sessionBreakdown:'በወተት ጊዜ', morning:'ጠዋት', afternoon:'ከሰዓት በኋላ', evening:'ማታ',
    milkAccountability:'የወተት ሂሳብ', harvested:'የታለበ', deliveredToBuyers:'ለደንበኞች የተሰጠ', remainingMilk:'ለቤት / ለጥጃ / ያልተቆጠረ', financialSummary:'የገንዘብ ማጠቃለያ', totalRevenue:'ጠቅላላ ገቢ', actualCashCollected:'በእጅ የተሰበሰበ ገንዘብ', buyerDeliveryRevenue:'የዱቤ ወተት ሽያጭ', cashMilkSales:'የጥሬ ወተት ሽያጭ', totalExpenses:'ጠቅላላ ወጪ', productionCostPerLiter:'የሊትር ምርት ወጪ', expenseBreakdown:'ወጪ በምድብ',
    topProducers:'ከፍተኛ ወተት የሚሰጡ', lowestProducers:'ዝቅተኛ ወተት የሚሰጡ', averageDaily:'የቀን አማካይ', herdActivity:'የመንጋ እንቅስቃሴ', inseminations:'ማዳቀል / AI', calvings:'የወሊድ ብዛት', healthTreatments:'የጤና ሕክምናዎች', shareExport:'አጋራ / አውጣ', shareTextSummary:'የጽሑፍ ማጠቃለያ አጋራ', exportPdfReport:'PDF ሪፖርት አውጣ', applyRange:'የቀን ክልሉን ተግብር', invalidDateRange:'ትክክለኛ ቀኖችን ያስገቡ። የመጀመሪያው ቀን ከመጨረሻው ቀን በፊት ወይም እኩል መሆን አለበት።', reportExportFailed:'ሪፖርቱን ማውጣት አልተቻለም።', shareReportFailed:'ሪፖርቱን ማጋራት አልተቻለም።',
  },
  om: {
    farmReports:'Gabaasa Qonnaa', dailyToday:'Guyyaa (Har’a)', weeklyLast7Days:'Torban (Guyyaa 7 Darban)', monthlyLast30Days:'Ji’a (Guyyaa 30 Darban)', customRange:'Daangaa Guyyaa Filatamaa', startDate:'Guyyaa jalqabaa', endDate:'Guyyaa dhumaa', selectedDateRange:'Daangaa guyyaa filatame',
    milkProduction:'Oomisha Aannanii', totalMilkLiters:'Aannan waliigalaa', averageMilkPerDay:'Giddugaleessa guyyaa', averagePerLactatingCow:'Giddugaleessa sa’a aannanii tokkoof / guyyaa', sessionBreakdown:'Akka yeroo aannanitti', morning:'Ganama', afternoon:'Waaree booda', evening:'Galgala',
    milkAccountability:'Herrega Aannanii', harvested:'Aannan raawwatame', deliveredToBuyers:'Maamiltootaaf kenname', remainingMilk:'Manaaf / jabbii / hin lakkaa’amne', financialSummary:'Cuunfaa Maallaqaa', totalRevenue:'Galii waliigalaa', actualCashCollected:'Maallaqa dhugaa walitti qabame', buyerDeliveryRevenue:'Gurgurtaa liqii', cashMilkSales:'Gurgurtaa aannan maallaqa harkaa', totalExpenses:'Baasiin waliigalaa', productionCostPerLiter:'Baasiin oomishaa liitira tokkoof', expenseBreakdown:'Baasiin akka ramaddii',
    topProducers:'Sa’a aannan baay’ee kennan', lowestProducers:'Sa’a aannan xiqqaa kennan', averageDaily:'Giddugaleessa guyyaa', herdActivity:'Sochii Garee Sa’aa', inseminations:'AI / wal-qunnamtii', calvings:'Dhaloota', healthTreatments:'Yaala Fayyaa', shareExport:'Qoodi / Alatti baasi', shareTextSummary:'Cuunfaa barruu qoodi', exportPdfReport:'Gabaasa PDF baasi', applyRange:'Daangaa hojii irra oolchi', invalidDateRange:'Guyyaa sirrii galchi. Guyyaan jalqabaa guyyaa dhumaa dura ykn walqixa ta’uu qaba.', reportExportFailed:'Gabaasa baasuun hin danda’amne.', shareReportFailed:'Gabaasa qooduun hin danda’amne.',
  },
};

export function buyerText(language: AppLanguage, key: BuyerTranslationKey): string {
  return farmReportTranslations[language][key] ?? translations[language][key] ?? key;
}

export function formatBuyerStatement(
  language: AppLanguage,
  buyer: Buyer,
  transactions: BuyerTransaction[],
  balance: BuyerBalance,
): string {
  const liters = balance.unpaid_liters.toFixed(2);
  const amount = formatETB(balance.unpaid_etb).replace(/ ETB$/, '');
  const summary = language === 'am'
    ? `የወተት ሂሳብ መግለጫ ለ ${buyer.name}: ያልተከፈለ ወተት = ${liters} ሊትር | ጠቅላላ ቀሪ ሂሳብ = ${amount} ብር።`
    : language === 'om'
      ? `Ibsa Herrega Aannanii kan ${buyer.name}: Aannan Hin Kaffalamne = Liitira ${liters} | Waliigala Kaffaltii = ${amount} ETB.`
      : `Milk Statement for ${buyer.name}: Unpaid Milk = ${liters} Liters | Total Due = ${formatETB(balance.unpaid_etb)}.`;
  const details = [...transactions]
    .sort((a, b) => a.date.localeCompare(b.date) || a.id - b.id)
    .map((transaction) => {
      if (transaction.type === 'DELIVERY') {
        if (language === 'am') return `${transaction.date}: የተወሰደ ወተት ${transaction.liters.toFixed(2)} ሊትር × ${formatETB(transaction.unit_price)}/ሊትር = ${formatETB(transaction.total_etb)}`;
        if (language === 'om') return `${transaction.date}: Aannan fudhatame ${transaction.liters.toFixed(2)} Liitira × ${formatETB(transaction.unit_price)}/L = ${formatETB(transaction.total_etb)}`;
        return `${transaction.date}: Milk taken ${transaction.liters.toFixed(2)} Liters × ${formatETB(transaction.unit_price)}/L = ${formatETB(transaction.total_etb)}`;
      }
      if (language === 'am') return `${transaction.date}: የተከፈለ ${formatETB(transaction.total_etb)}`;
      if (language === 'om') return `${transaction.date}: Kaffaltii ${formatETB(transaction.total_etb)}`;
      return `${transaction.date}: Payment ${formatETB(transaction.total_etb)}`;
    });
  const detailsTitle = language === 'am' ? 'የወተት መውሰጃ ዝርዝር:' : language === 'om' ? 'Tarree aannanii fudhatame:' : 'Milk taken by date:';
  return [summary, '', detailsTitle, ...(details.length ? details : [buyerText(language, 'noTransactions')])].join('\n');
}

export function formatETB(amount: number): string {
  return `${(Number.isFinite(amount) ? amount : 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ETB`;
}
