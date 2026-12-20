/* ============================================================
   Loop — care shop catalog
   Demo snapshots are labelled; a live Olostep check replaces them.
   ============================================================ */
window.LOOP_SHOP = (function () {
  "use strict";

  var MEDICINES = [
    {
      id: "amlodipine-5",
      name: "Amlodipine 5 mg",
      brand: "Cipla",
      form: "30 tablets",
      price: 85,
      tag: "Daily medicine",
      category: "medicine",
      img: "assets/med-amlodipine.svg",
      alt: "Blister pack of tablets on warm paper",
      query: "amlodipine 5 mg tablets online pharmacy",
      snapshot: {
        url: "https://www.apollopharmacy.in/",
        excerpt: "Apollo Pharmacy (demo snapshot): Amlodipine 5 mg, 30 tablets, in stock at the Kothrud store. Prescription required at checkout."
      }
    },
    {
      id: "metformin-500",
      name: "Metformin 500 mg",
      brand: "USV",
      form: "15 tablets",
      price: 60,
      tag: "Daily medicine",
      category: "medicine",
      img: "assets/med-metformin.svg",
      alt: "Amber medicine bottle on warm paper",
      query: "metformin 500 mg tablets online pharmacy",
      snapshot: {
        url: "https://www.medplus.in/",
        excerpt: "MedPlus (demo snapshot): Metformin 500 mg, 15 tablets, available for pickup at Kothrud. Prescription required."
      }
    },
    {
      id: "vitamin-d3",
      name: "Vitamin D3 softgels",
      brand: "HealthKart",
      form: "60 softgels",
      price: 95,
      tag: "Supplement",
      category: "medicine",
      img: "assets/med-vitamin-d.svg",
      alt: "Supplement dropper bottle and golden capsules on warm paper",
      query: "vitamin d3 softgels online pharmacy",
      snapshot: {
        url: "https://www.pharmeasy.in/",
        excerpt: "PharmEasy (demo snapshot): Vitamin D3 softgels, 60 count, in stock. No prescription required for this pack size."
      }
    },
    {
      id: "ors-sachets",
      name: "ORS sachets",
      brand: "Electral",
      form: "10 sachets",
      price: 45,
      tag: "Recovery",
      category: "medicine",
      img: "assets/med-ors.svg",
      alt: "Stack of ORS sachets on warm paper",
      query: "ors sachets online pharmacy",
      snapshot: {
        url: "https://www.1mg.com/",
        excerpt: "1mg (demo snapshot): ORS sachets, pack of 10, in stock. Commonly kept for dehydration at home."
      }
    },
    {
      id: "bp-monitor",
      name: "Home BP monitor",
      brand: "Omron",
      form: "Upper-arm cuff",
      price: 1899,
      tag: "Care device",
      category: "device",
      img: "assets/med-bp-monitor.svg",
      alt: "Home blood-pressure monitor with cuff on warm paper",
      query: "omron home blood pressure monitor upper arm",
      snapshot: {
        url: "https://www.apollopharmacy.in/",
        excerpt: "Apollo Pharmacy (demo snapshot): Omron upper-arm BP monitor, in stock. Readings should be shared with the clinic, not self-interpreted."
      }
    },
    {
      id: "pill-organizer",
      name: "Weekly pill organizer",
      brand: "Loop care kit",
      form: "7-day · sage",
      price: 299,
      tag: "Care kit",
      category: "kit",
      img: "assets/med-pill-organizer.svg",
      alt: "Sage weekly pill organizer on warm paper",
      query: "weekly pill organizer 7 day",
      snapshot: {
        url: "https://www.medplus.in/",
        excerpt: "MedPlus (demo snapshot): 7-day pill organizer, sage, in stock. Helps the morning medicine check-in stay one visual task."
      }
    }
  ];

  return { MEDICINES: MEDICINES };
})();
