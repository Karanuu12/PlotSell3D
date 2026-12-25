// ABC Developers PROTOTYPE site — demo data (Akkalkot Gramin layout kept as-is
// for demonstration). Not a live sales site for any builder project.
export default {
  name:'Akkalkot Gramin', place:'Gat No. 680/1, Akkalkot, Solapur',
  builder:'ABC Developers', phone:'+91 99238 45003', whatsapp:'919923845003',
  email:'', website:'',
  address:'',
  prototype:true,
  rera:'',         // RERA number, shown when filled
  isDemoData:true, // prototype sample availability

  /* --- Site position (Phase 1). Supplied by the client, never guessed. ---
     lat/lng is where layout coordinate (0,0) sits on the ground; -z is north.
     Client fix: 17°30'30.7"N 76°12'29.9"E -> Naganhalli, Itage, Akkalkot, Solapur 413216.
     The three layout-corner GPS points were not supplied, so the initial
     placement uses this single site point and is refined visually with ?align. */
  site:{ lat:17.5085278, lng:76.2083056 },
  // GPS of the three layout corners, once supplied (used to auto-fit instead of ?align):
  corners:[],

  /* Placement of the imagery under the layout. Open the site with ?align,
     drag/twist/pinch until the roads sit on the real roads, press
     "Copy config" and paste the values below. */
  align:{ x:0, z:0, rot:0, scale:1 },

  /* Esri World Imagery. The key is injected at build time from .env
     (ESRI_API_KEY) and is never written into this file. Without a key the
     build falls back to Esri's open World_Imagery tile endpoint. */
  imagery:{
    attribution:'Imagery © Esri, Maxar, Earthstar Geographics, and the GIS User Community',
    terms:'https://www.esri.com/en-us/legal/terms/full-master-agreement',
  },
}
