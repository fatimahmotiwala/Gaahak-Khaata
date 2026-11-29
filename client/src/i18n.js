// All words shown on screen live here, in two languages.
// Screens never hard-code text: they use t('key') instead.
// If a Roman Urdu word is missing, the app shows the English one,
// so nothing is ever blank.
//
// TODO: ask real shopkeepers which words feel natural, then fix these.

export const dictionaries = {
  en: {
    appName: 'Gaahak Khaata',
    dashboard: 'Dashboard',
    customers: 'Customers',
    logout: 'Log out',
    switchShop: 'Switch shop',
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

    save: 'Save',
    cancel: 'Cancel',
    close: 'Close',
    credit: 'Credit',
    payment: 'Payment',
    balance: 'Balance',
  },

  ur: {
    appName: 'Gaahak Khaata',
    dashboard: 'Hisaab',
    customers: 'Gaahak',
    logout: 'Logout',
    switchShop: 'Dukaan badlein',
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

    save: 'Mehfooz karein',
    cancel: 'Cancel',
    close: 'Band karein',
    credit: 'Udhaar',
    payment: 'Wasooli',
    balance: 'Baqaya',
  },
};
