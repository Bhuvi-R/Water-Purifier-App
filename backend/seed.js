// Run: node seed.js  (needs serviceAccountKey.json in this folder)
const admin = require('firebase-admin');
admin.initializeApp({ credential: admin.credential.cert(require('./serviceAccountKey.json')) });
const db = admin.firestore();

const catalog = {
  'Water Purifiers': [['Domestic RO Purifier 7L',8999],['Domestic RO+UV Purifier 8L',11499],['Domestic RO+UV+UF Purifier 10L',13999],['UV Wall Purifier',5499],['UF Gravity Purifier 18L',2199],['Alkaline RO Purifier 9L',14999],['Under-Sink RO Purifier',15999],['Copper RO Purifier 8L',13499],['Commercial RO Plant 25 LPH',18999],['Commercial RO Plant 50 LPH',27999],['Commercial RO Plant 100 LPH',44999]],
  'Water Dispensers': [['Tabletop Dispenser Normal',1499],['Tabletop Dispenser Hot and Normal',3299],['Floor Dispenser Hot and Cold',7999],['Floor Dispenser 3 Tap',8999],['Bottom Loading Dispenser',12999],['Dispenser with Cooling Cabinet',9999],['Compact Hot and Cold Dispenser',6499],['Manual Bottle Pump Dispenser',299],['USB Rechargeable Bottle Dispenser',549],['Stainless Steel Water Cooler 40L',21999],['Stainless Steel Water Cooler 80L',32999]],
  'Water Pumps': [['RO Booster Pump 75 GPD',1299],['RO Booster Pump 100 GPD',1599],['RO Booster Pump 400 GPD',3499],['Self-Priming Monoblock Pump 0.5 HP',3299],['Self-Priming Monoblock Pump 1 HP',5499],['Centrifugal Pump 1 HP',6299],['Submersible Pump 1 HP',8499],['Openwell Submersible Pump 1.5 HP',11999],['Pressure Booster Pump',4499],['Raw Water Feed Pump',3999],['Shallow Well Jet Pump 1 HP',7499]],
  'Filters': [['RO Membrane 75 GPD',1199],['RO Membrane 100 GPD',1499],['RO Membrane 400 GPD',3999],['Spun Sediment Filter 10 inch',149],['Wound Sediment Filter 20 inch',449],['Activated Carbon Block Filter',349],['Granular Carbon Filter',299],['Inline Sediment Filter Cartridge',249],['Inline Post Carbon Cartridge',279],['UF Membrane Cartridge',499],['Alkaline Mineral Cartridge',599]],
  'Spare Parts': [['UV Lamp 11W',399],['UV Lamp 16W',549],['SMPS Adapter 24V',449],['Solenoid Valve 24V',299],['Float Valve',99],['Flow Restrictor 300 ml',79],['RO Membrane Housing',249],['Pre-Filter Housing 10 inch',399],['RO Storage Tank 12L',1299],['Faucet Tap for Purifier',199],['Quarter inch RO Tubing 10m',229]],
};

(async () => {
  const batch = db.batch();
  let n = 0;
  const list = [];
  for (const [category, items] of Object.entries(catalog)) {
    for (const [name, price] of items) {
      const id = 'p' + String(++n).padStart(3, '0');
      batch.set(db.doc('products/' + id), { name, category, price, stock: 500,
        description: `${name}. Demo catalog item in ${category}. Check size and fitting before ordering.` }, { merge: true });
      list.push(`${id}  ${name}`);
      batch.set(db.doc('dealerPrices/' + id), { price: Math.round(price * 0.8) });
    }
  }
  await batch.commit();
  require('fs').writeFileSync('photo-list.txt', list.join('\n'));
  console.log(`Added ${n} products`);
})();
