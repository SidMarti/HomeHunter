// The exact consent wording for each kind of form. The page shows this text AND the server stores this text
// (not whatever the browser sends), so the record of what someone agreed to cannot be altered from the browser.
// Changing any wording: bump CONSENT_VERSION so old records still show what was displayed at the time.
// Have a lawyer review this wording (see LAUNCH_CHECKLIST.md).
export const CONSENT_VERSION = 'v1';

const TAIL = 'Consent is not a condition of any purchase or service. Message and data rates may apply. Reply STOP to opt out of texts.';

export const consentFor = (key, site) => {
  switch (key) {
    case 'sharing':
      return `By checking this box, I agree that ${site.brand}, operated by ${site.brokerage}, may share my information with independent real estate agents and brokerages, and that they and ${site.brokerage} may contact me by phone, text (including automated dialing or messaging) and email at the details above about my real estate request. ${TAIL}`;
    case 'financing':
      return `By checking this box, I agree that ${site.brand}, operated by ${site.brokerage}, and mortgage lenders it works with may contact me by phone, text (including automated dialing or messaging) and email at the details above about financing options. ${TAIL}`;
    case 'default':
      return `By checking this box, I agree that ${site.brokerage} and its agents may contact me by phone, text (including automated dialing or messaging) and email at the details above about real estate services. ${TAIL}`;
    default:
      return null;
  }
};
