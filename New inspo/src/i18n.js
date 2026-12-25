/* Marathi (default) + English UI strings for the ABC Developers prototype site.
   Static markup uses data-i18n="key"; dynamic strings call t('key', {vars}). */
const STR = {
  en: {
    docTitle: 'Akkalkot Gramin plots | ABC Developers — Prototype',
    plots: 'Plots', nearby: 'Nearby', all: 'All', available: 'Available', recommended: 'Recommended',
    saved: 'Saved', homes: 'Homes', evening: 'Evening', tour: 'Tour', stop: 'Stop', allplots: 'All plots',
    loading: 'Preparing your layout…',
    protoBar: 'Prototype demo by ABC Developers — want a site like this for your project? View our pamphlet',
    protoAbout: 'This is a prototype demo website built by ABC Developers to show builders what an interactive 3D plotting site can do. Layout, plot sizes and availability shown here are sample data for demonstration.',
    adTitle: 'Want a website like this for your plotting project?',
    plotWord: 'Plot', facingWord: 'facing', roadOn: ' road', roadsTwo: 'two sides', roadsMany: 'sides',
    statusAvailable: 'Available', statusBooked: 'Booked', statusSold: 'Sold', sample: 'sample', recTag: '★ Recommended',
    viewAbove: 'Above', viewRoad: 'From the road', viewTop: 'Top',
    askWa: 'Ask on WhatsApp', call: 'Call', save: 'Save', savedTag: 'Saved ✓',
    sideFront: 'Front', sideBack: 'Back', sideLeft: 'Left', sideRight: 'Right',
    dirN: 'North', dirS: 'South', dirE: 'East', dirW: 'West',
    typeOnPlan: 'Type on plan',
    disclaimer: 'Proposed layout, subject to final approval. Confirm sizes on the sanctioned plan before booking.',
    amenitySpace: 'Amenity space', openSpace: 'Open space',
    amenityDesc: 'Marked on the plan as amenity space. Its final use is not specified yet.',
    openDesc: 'Recreational open space reserved inside the layout.',
    phone: 'Phone', email: 'Email', office: 'Office', website: 'Website', registration: 'RERA',
    aboutBlurb: 'Interactive 3D plotting websites for builders — masterplan, plot details and WhatsApp enquiries in one place.',
    nearbyTitle: 'Nearby', nearbySub: 'Opens Google Maps around the site.',
    nearItems: ['Swami Samarth Temple', 'Schools', 'Hospitals', 'Shopping', 'Banks', 'Bus stand', 'Railway station'],
    toastPlots: 'plots', toastRec: 'recommended', toastAvail: 'available', toastAvailSample: 'available (sample data)', toastSaved: 'saved',
    homesToast: 'Sample homes to show scale. Your home is your own design.',
    sumLine: '{n} plots from {min} to {max} sq ft. Tap any plot to see it up close.',
    sumSample: ' Availability shown is a sample.',
    tour1: '{n} plots, from {min} to {max} sq ft.',
    tour2: '{area} sq ft of open space inside the layout.',
    tour3: 'Two amenity spaces are set aside on the plan.',
    tour4: 'Internal roads are 9 m and 12 m wide.',
    tour5a: 'Tap any plot to see its size and sides.',
    tour5b: '{n} plots are available now.',
    pamphAlt: 'ABC Developers pamphlet — interactive 3D plotting websites for builders',
    close: 'Close', prevPlot: 'Previous plot', nextPlot: 'Next plot',
  },
  mr: {
    docTitle: 'अक्कलकोट ग्रामीण प्लॉट | ABC Developers — प्रोटोटाइप',
    plots: 'प्लॉट्स', nearby: 'जवळपास', all: 'सर्व', available: 'उपलब्ध', recommended: 'शिफारसकृत',
    saved: 'जतन केलेले', homes: 'घरे', evening: 'संध्याकाळ', tour: 'फेरी', stop: 'थांबवा', allplots: 'सर्व प्लॉट',
    loading: 'तुमची मांडणी तयार होत आहे…',
    protoBar: 'ABC Developers चं प्रोटोटाइप डेमो — तुमच्या प्रकल्पासाठी असं वेबसाइट हवंय? पॅम्फलेट पहा',
    protoAbout: 'हे ABC Developers ने बनवलेलं प्रोटोटाइप डेमो वेबसाइट आहे — बिल्डर्सना दाखवण्यासाठी की इंटरॅक्टिव्ह 3D प्लॉटिंग वेबसाइट कसं काम करतं. इथे दिसणारी मांडणी, प्लॉट आकार आणि उपलब्धता ही केवळ नमुना माहिती आहे.',
    adTitle: 'तुमच्या प्लॉटिंग प्रकल्पासाठी असं वेबसाइट हवंय?',
    plotWord: 'प्लॉट', facingWord: 'तोंड', roadOn: ' रस्त्यावर', roadsTwo: 'दोन बाजूंनी रस्ते', roadsMany: 'बाजूंनी रस्ते',
    statusAvailable: 'उपलब्ध', statusBooked: 'बुक्ड', statusSold: 'विकला', sample: 'नमुना', recTag: '★ शिफारसकृत',
    viewAbove: 'वरून', viewRoad: 'रस्त्यावरून', viewTop: 'टॉप',
    askWa: 'WhatsApp वर विचारा', call: 'कॉल करा', save: 'जतन करा', savedTag: 'जतन केले ✓',
    sideFront: 'समोर', sideBack: 'मागे', sideLeft: 'डावे', sideRight: 'उजवे',
    dirN: 'उत्तर', dirS: 'दक्षिण', dirE: 'पूर्व', dirW: 'पश्चिम',
    typeOnPlan: 'प्लॅनवरील प्रकार',
    disclaimer: 'प्रस्तावित मांडणी, अंतिम मंजुरीस अधीन. बुकिंगपूर्वी मंजूर प्लॅनवर आकारांची खात्री करा.',
    amenitySpace: 'सुविधा जागा', openSpace: 'खुली जागा',
    amenityDesc: 'प्लॅनमध्ये सुविधा जागा म्हणून दर्शवलेली. तिचा अंतिम वापर अद्याप निश्चित नाही.',
    openDesc: 'मांडणीमध्ये राखीव मनोरंजन खुली जागा.',
    phone: 'फोन', email: 'ईमेल', office: 'कार्यालय', website: 'वेबसाइट', registration: 'RERA',
    aboutBlurb: 'बिल्डर्ससाठी इंटरॅक्टिव्ह 3D प्लॉटिंग वेबसाइट — मास्टरप्लॅन, प्लॉट तपशील आणि WhatsApp चौकशी एकाच ठिकाणी.',
    nearbyTitle: 'जवळपासची ठिकाणे', nearbySub: 'Google Maps वर साइटभोवती उघडते.',
    nearItems: ['स्वामी समर्थ मंदिर', 'शाळा', 'रुग्णालये', 'खरेदी', 'बँका', 'बस स्थानक', 'रेल्वे स्थानक'],
    toastPlots: 'प्लॉट', toastRec: 'शिफारसकृत', toastAvail: 'उपलब्ध', toastAvailSample: 'उपलब्ध (नमुना माहिती)', toastSaved: 'जतन केलेले',
    homesToast: 'नमुना घरे — आकार समजण्यासाठी. तुमचं घर तुमच्या स्वतःच्या डिझाइनचं असेल.',
    sumLine: '{n} प्लॉट — {min} ते {max} sq ft. जवळून पाहण्यासाठी कोणत्याही प्लॉटवर टॅप करा.',
    sumSample: ' उपलब्धता नमुना म्हणून दाखवली आहे.',
    tour1: '{n} प्लॉट, {min} ते {max} sq ft.',
    tour2: 'मांडणीच्या आत {area} sq ft खुली जागा.',
    tour3: 'प्लॅनमध्ये दोन सुविधा जागा राखीव आहेत.',
    tour4: 'अंतर्गत रस्ते 9 m आणि 12 m रुंद आहेत.',
    tour5a: 'आकार आणि बाजू पाहण्यासाठी कोणत्याही प्लॉटवर टॅप करा.',
    tour5b: 'सध्या {n} प्लॉट उपलब्ध आहेत.',
    pamphAlt: 'ABC Developers पॅम्फलेट — बिल्डर्ससाठी इंटरॅक्टिव्ह 3D प्लॉटिंग वेबसाइट',
    close: 'बंद करा', prevPlot: 'मागील प्लॉट', nextPlot: 'पुढील प्लॉट',
  },
};

let lang = 'mr';
try { lang = localStorage.getItem('abc-lang') === 'en' ? 'en' : 'mr'; } catch {}

export const uiLang = () => lang;
export function t(key, vars) {
  let s = (STR[lang] && STR[lang][key]) ?? STR.en[key] ?? key;
  if (Array.isArray(s)) return s;
  if (vars) for (const [k, v] of Object.entries(vars)) s = s.replaceAll('{' + k + '}', v);
  return s;
}
export function dirWord(d) { return t('dir' + d); }
export function statusWord(s) { return t(s === 'Available' ? 'statusAvailable' : s === 'Booked' ? 'statusBooked' : 'statusSold'); }

export function setLang(next, fire = true) {
  lang = next === 'en' ? 'en' : 'mr';
  try { localStorage.setItem('abc-lang', lang); } catch {}
  document.documentElement.lang = lang === 'mr' ? 'mr' : 'en';
  document.title = t('docTitle');
  document.querySelectorAll('[data-i18n]').forEach(el => { el.textContent = t(el.dataset.i18n); });
  document.querySelectorAll('[data-i18n-aria]').forEach(el => { el.setAttribute('aria-label', t(el.dataset.i18nAria)); });
  const lb = document.querySelector('#langBtn');
  if (lb) lb.textContent = lang === 'mr' ? 'EN' : 'मराठी';
  if (fire) window.dispatchEvent(new CustomEvent('langchange', { detail: lang }));
}
export function initLang() { setLang(lang, false); }
