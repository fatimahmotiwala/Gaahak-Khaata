// All words shown on screen live here, in three languages:
//   en = English
//   ur = Urdu, written in Urdu script (reads right to left)
//   ru = Roman Urdu (Urdu written with English letters)
// Screens never hard-code text: they use t('key') instead.
// If a word is missing in a language, the app shows the English one,
// so nothing is ever blank.
//
// TODO: ask real shopkeepers which words feel natural, then fix these.

// The picker shows each language in its OWN script, so people can find theirs.
// "short" is used on the small button in the top bar.
export const LANGUAGES = [
  { code: 'en', label: 'English', short: 'English' },
  { code: 'ur', label: 'اردو', short: 'اردو' },
  { code: 'ru', label: 'Roman Urdu', short: 'Roman' },
];

export const dictionaries = {
  en: {
    appName: 'Gaahak Khaata',
    dashboard: 'Dashboard',
    customers: 'Customers',
    logout: 'Log out',
    switchShop: 'Switch shop',
    language: 'Language',
    loading: 'Loading...',
    comingSoon: 'Coming soon',
    tryAgain: 'Try again',

    login: 'Log in',
    signup: 'Create account',
    phone: 'Phone number',
    password: 'Password',
    shopName: 'Shop name',
    chooseShop: 'Choose your shop',
    addShop: 'Add another shop',

    show: 'Show',
    hide: 'Hide',
    pleaseWait: 'Please wait...',
    noAccount: 'New here?',
    haveAccount: 'Already have an account?',
    noShops: 'You have no shops yet. Add one below.',
    current: 'Open now',
    back: 'Back',

    // Form errors. If MIN_PASSWORD_LENGTH changes (utils/validation.js), change the 8 here too.
    errPhone: 'Phone number must be 11 digits, like 0300-1234567.',
    errPasswordEmpty: 'Enter your password.',
    errPasswordShort: 'Password must be at least 8 characters.',
    errShopName: 'Enter your shop name.',
    errShopLong: 'Shop name can be at most 50 characters.',
    errPasswordRules: 'Password needs at least one letter and one number.',
    passwordHint: '8 or more characters, with a letter and a number.',

    save: 'Save',
    cancel: 'Cancel',
    close: 'Close',
    credit: 'Credit',
    payment: 'Payment',
    balance: 'Balance',

    // Customers screen
    add: 'Add',
    addCustomer: 'Add customer',
    editCustomer: 'Edit customer',
    customerName: 'Customer name',
    phoneOptional: 'Phone (optional)',
    notesOptional: 'Notes (optional)',
    searchPlaceholder: 'Name or phone',
    onlyOwing: 'Only customers who owe',
    noCustomers: 'No customers found. Tap Add to create one.',
    noMatches: 'No customer matches your search.',
    errCustomerName: "Enter the customer's name.",
    owes: 'Owes',
    advance: 'Paid in advance',
    allClear: 'All clear',
  },

  ur: {
    appName: 'گاہک کھاتہ',
    dashboard: 'حساب',
    customers: 'گاہک',
    logout: 'لاگ آؤٹ',
    switchShop: 'دکان بدلیں',
    language: 'زبان',
    loading: 'انتظار کریں...',
    comingSoon: 'جلد آ رہا ہے',
    tryAgain: 'دوبارہ کوشش کریں',

    login: 'لاگ اِن',
    signup: 'نیا کھاتہ بنائیں',
    phone: 'فون نمبر',
    password: 'پاس ورڈ',
    shopName: 'دکان کا نام',
    chooseShop: 'اپنی دکان چنیں',
    addShop: 'نئی دکان شامل کریں',

    show: 'دکھائیں',
    hide: 'چھپائیں',
    pleaseWait: 'انتظار کریں...',
    noAccount: 'نئے ہیں؟',
    haveAccount: 'پہلے سے کھاتہ ہے؟',
    noShops: 'ابھی کوئی دکان نہیں۔ نیچے سے شامل کریں۔',
    current: 'کھلی ہوئی ہے',
    back: 'واپس',

    errPhone: 'فون نمبر 11 ہندسوں کا ہونا چاہیے، جیسے 0300-1234567۔',
    errPasswordEmpty: 'اپنا پاس ورڈ لکھیں۔',
    errPasswordShort: 'پاس ورڈ کم از کم 8 حروف کا ہونا چاہیے۔',
    errShopName: 'دکان کا نام لکھیں۔',
    errShopLong: 'دکان کا نام زیادہ سے زیادہ 50 حروف کا ہو سکتا ہے۔',
    errPasswordRules: 'پاس ورڈ میں کم از کم ایک حرف اور ایک نمبر ہونا چاہیے۔',
    passwordHint: '8 یا زیادہ حروف، جن میں ایک حرف اور ایک نمبر ہو۔',

    save: 'محفوظ کریں',
    cancel: 'منسوخ کریں',
    close: 'بند کریں',
    credit: 'ادھار',
    payment: 'وصولی',
    balance: 'بقایا',

    // Customers screen
    add: 'نیا',
    addCustomer: 'نیا گاہک',
    editCustomer: 'گاہک میں تبدیلی',
    customerName: 'گاہک کا نام',
    phoneOptional: 'فون (ضروری نہیں)',
    notesOptional: 'نوٹ (ضروری نہیں)',
    searchPlaceholder: 'نام یا فون',
    onlyOwing: 'صرف بقایا والے گاہک',
    noCustomers: 'کوئی گاہک نہیں ملا۔ نیا گاہک بنانے کے لیے "نیا" دبائیں۔',
    noMatches: 'آپ کی تلاش سے کوئی گاہک نہیں ملا۔',
    errCustomerName: 'گاہک کا نام لکھیں۔',
    owes: 'بقایا',
    advance: 'پیشگی',
    allClear: 'حساب صاف',
  },

  ru: {
    appName: 'Gaahak Khaata',
    dashboard: 'Hisaab',
    customers: 'Gaahak',
    logout: 'Logout',
    switchShop: 'Dukaan badlein',
    language: 'Zubaan',
    loading: 'Ruk jayein...',
    comingSoon: 'Jald aa raha hai',
    tryAgain: 'Dobara koshish karein',

    login: 'Login',
    signup: 'Naya khaata banayein',
    phone: 'Phone number',
    password: 'Password',
    shopName: 'Dukaan ka naam',
    chooseShop: 'Apni dukaan chunein',
    addShop: 'Nayi dukaan shamil karein',

    show: 'Dikhayein',
    hide: 'Chupayein',
    pleaseWait: 'Ruk jayein...',
    noAccount: 'Naye hain?',
    haveAccount: 'Pehle se khaata hai?',
    noShops: 'Abhi koi dukaan nahi. Neeche se shamil karein.',
    current: 'Khuli hui hai',
    back: 'Wapas',

    errPhone: 'Phone number 11 digits ka hona chahiye, jaise 0300-1234567.',
    errPasswordEmpty: 'Apna password likhein.',
    errPasswordShort: 'Password kam az kam 8 huroof ka hona chahiye.',
    errShopName: 'Dukaan ka naam likhein.',
    errShopLong: 'Dukaan ka naam zyada se zyada 50 huroof ka ho sakta hai.',
    errPasswordRules: 'Password mein kam az kam ek harf aur ek number hona chahiye.',
    passwordHint: '8 ya zyada huroof, jin mein ek harf aur ek number ho.',

    save: 'Mehfooz karein',
    cancel: 'Cancel',
    close: 'Band karein',
    credit: 'Udhaar',
    payment: 'Wasooli',
    balance: 'Baqaya',

    // Customers screen
    add: 'Naya',
    addCustomer: 'Naya gaahak',
    editCustomer: 'Gaahak mein tabdeeli',
    customerName: 'Gaahak ka naam',
    phoneOptional: 'Phone (zaroori nahi)',
    notesOptional: 'Note (zaroori nahi)',
    searchPlaceholder: 'Naam ya phone',
    onlyOwing: 'Sirf baqaya wale gaahak',
    noCustomers: 'Koi gaahak nahi mila. Naya gaahak banane ke liye "Naya" dabayein.',
    noMatches: 'Aap ki talash se koi gaahak nahi mila.',
    errCustomerName: 'Gaahak ka naam likhein.',
    owes: 'Baqaya',
    advance: 'Peshgi',
    allClear: 'Hisaab saaf',
  },
};
