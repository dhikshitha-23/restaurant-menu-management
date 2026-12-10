const seed = {
  users:[{user:'admin',pass:'MenuPro#Demo26',role:'Admin'}],
  cats:['Appetizers','Soups & Salads','Main Course','Pizzas','Burgers','Desserts','Beverages','Specials'].map((name,i)=>({id:i+1,name})),
  tags:['Vegetarian','Non-Vegetarian','Vegan','Gluten-Free','Dairy-Free','Spicy',"Chef's Special"].map((name,i)=>({id:i+1,name})),
    items:[
    ['Paneer Tikka','Char-grilled cottage cheese',220,0,'Appetizers','Vegetarian, Spicy','Available',120],
    ['Chicken 65','Crispy spiced chicken',240,0,'Appetizers','Non-Vegetarian, Spicy','Available',160],
    ['Gobi Manchurian','Cauliflower in tangy sauce',180,0,'Appetizers','Vegan','Available',90],
    ['Tomato Soup','Creamy roasted tomato',110,0,'Soups & Salads','Vegetarian','Available',60],
    ['Sweet Corn Soup','Corn and vegetables',120,0,'Soups & Salads','Vegan','Available',55],
    ['Greek Salad','Cucumber, olives, feta',190,0,'Soups & Salads','Vegetarian','New Item',30],
    ['Chicken Biryani','Seeraga samba rice and chicken',280,10,'Main Course',"Non-Vegetarian, Chef's Special",'Available',210],
    ['Paneer Butter Masala','Paneer in tomato gravy',240,0,'Main Course','Vegetarian','Available',140],
    ['Veg Fried Rice','Wok-tossed rice',180,0,'Main Course','Vegan','Available',100],
    ['Margherita','Tomato, mozzarella, basil',250,0,'Pizzas','Vegetarian','New Item',75],
    ['Farmhouse Pizza','Onion, capsicum, mushroom',320,0,'Pizzas','Vegetarian','Available',80],
    ['Pepperoni Pizza','Chicken pepperoni and cheese',360,5,'Pizzas','Non-Vegetarian','Available',95],
    ['Veg Burger','Crispy vegetable patty',140,0,'Burgers','Vegetarian','Available',85],
    ['Chicken Burger','Grilled chicken patty',180,0,'Burgers','Non-Vegetarian','Available',110],
    ['Paneer Burger','Spiced paneer patty',170,0,'Burgers','Vegetarian, Spicy','Limited Stock',50],
    ['Gulab Jamun','Warm syrup dumplings',90,0,'Desserts','Vegetarian','Available',130],
    ['Chocolate Brownie','Fudgy brownie',150,0,'Desserts','Vegetarian','Available',70],
    ['Fruit Bowl','Fresh seasonal fruit',120,0,'Desserts','Vegan, Gluten-Free','Available',40],
    ['Filter Coffee','South Indian coffee',50,0,'Beverages','Vegetarian','Available',200],
    ['Lime Soda','Fresh lime and soda',60,0,'Beverages','Vegan','Available',115],
    ['Mango Lassi','Mango yogurt drink',90,0,'Beverages','Vegetarian','Out of Stock',65]
  ].map(([name,desc,price,discount,cat,tags,status,sold],i)=>({id:i+1,name,desc,price,discount,cat,tags,status,sold,image:''})),
  stock:[{id:1,name:'Paneer (kg)',qty:4,min:5},{id:2,name:'Chicken (kg)',qty:18,min:8},{id:3,name:'Rice (kg)',qty:30,min:10}],
  log:[]
};
let db = seed, me = null;
try { db = JSON.parse(localStorage.getItem('menupro-v3')) || seed; } catch (e) {}

const $ = s => document.querySelector(s);
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const final = i => Math.round(i.price * (1 - i.discount / 100));
const low = () => db.stock.filter(s => s.qty <= s.min);
function save(change) {
  if (change) db.log.unshift({v:db.log.length + 1, change, by:me.user, at:new Date().toLocaleString()});
  try { localStorage.setItem('menupro-v3', JSON.stringify(db)); } catch (e) {}
}

const forms = {
  cats:[['name']], tags:[['name']],
  stock:[['name'],['qty','number'],['min','number']],
  items:[['name'],['desc'],['price','number'],['discount','number'],['cat',()=>db.cats.map(c=>c.name)],['tags'],['status',()=>['Available','Limited Stock','Out of Stock','New Item']],['image','url']]
};
const labels = {desc:'Description',discount:'Discount %',cat:'Category',tags:'Dietary tags (comma separated)',image:'Image URL (optional)',min:'Low stock level',qty:'Quantity'};
const canEdit = key => me.role !== 'Staff' || key === 'stock';

function edit(key, id) {
  const old = db[key].find(x => x.id === id) || {};
  $('#dlgForm').innerHTML = forms[key].map(([f,type]) => {
    const label = labels[f] || f[0].toUpperCase() + f.slice(1);
    if (typeof type === 'function')
      return `<label>${label} <select name="${f}">${type().map(o=>`<option ${o===old[f]?'selected':''}>${esc(o)}</option>`).join('')}</select></label>`;
    const extra = type === 'number' ? `min="0" ${f==='discount'?'max="100"':''}` : '';
    const need = ['name','price','qty','min'].includes(f) ? 'required' : '';
    return `<label>${label}<br><input name="${f}" type="${type||'text'}" ${extra} ${need} value="${esc(old[f] ?? (f==='discount'?0:''))}"></label>`;
  }).join('') + '<button value="ok">Save</button><button value="no" class="alt" formnovalidate>Cancel</button>';
  $('#dlgForm').onsubmit = e => {
    if (e.submitter.value !== 'ok') return;
    const data = Object.fromEntries(new FormData(e.target));
    forms[key].forEach(([f,t]) => { if (t === 'number') data[f] = Number(data[f]); });
    if (old.id) {
      if (key === 'cats') db.items.forEach(i => { if (i.cat === old.name) i.cat = data.name; });
      Object.assign(old, data);
    } else db[key].push({id:Date.now(), sold:0, ...data});
    save(`${old.id?'Edited':'Added'} ${key}: ${data.name}`); render();
  };
  $('#dlg').showModal();
}
function del(key, id) {
  const x = db[key].find(r => r.id === id);
  if (key === 'cats' && db.items.some(i => i.cat === x.name)) return alert('Move or delete the items in this category first.');
  if (!confirm(`Delete ${x.name}?`)) return;
  db[key] = db[key].filter(r => r !== x);
  save(`Deleted ${key}: ${x.name}`); render();
}

const table = (head, rows) => `<div class="scroll"><table><tr>${head.map(h=>`<th>${h}</th>`).join('')}</tr>${rows.map(r=>`<tr>${r.map(c=>`<td>${c}</td>`).join('')}</tr>`).join('')}</table></div>`;
const actions = (key,id) => canEdit(key) ? `<button class="alt" onclick="edit('${key}',${id})">Edit</button> <button class="alt" onclick="del('${key}',${id})">Delete</button>` : 'View only';
const addBtn = (key,text) => canEdit(key) ? `<div class="bar"><button onclick="edit('${key}')">${text}</button></div>` : '';
const bars = list => { const max = Math.max(1,...list.map(l=>l[1])); return list.map(([n,v])=>`<div>${esc(n)}: ${v}<div class="meter" style="width:${v/max*100}%"></div></div>`).join(''); };
const popular = () => [...db.items].sort((a,b)=>b.sold-a.sold).slice(0,5).map(i=>[i.name,i.sold]);
const perCat = () => db.cats.map(c=>[c.name, db.items.filter(i=>i.cat===c.name).length]);
const simple = (key,text) => addBtn(key,text) + table(['Name','Actions'], db[key].map(x=>[esc(x.name), actions(key,x.id)]));

const pages = {
  Dashboard:['🏠', () => `<div class="grid">${[['Menu items',db.items.length],['Categories',db.cats.length],['Low stock alerts',low().length]].map(([l,n])=>`<div class="card"><b class="big">${n}</b>${l}</div>`).join('')}</div>
    <div class="grid"><div class="card"><h3>Popular items</h3>${bars(popular())}</div><div class="card"><h3>Items per category</h3>${bars(perCat())}</div><div class="card"><h3>Inventory alerts</h3>${low().map(s=>`<p>${esc(s.name)}: ${s.qty} left</p>`).join('')||'All stocked.'}</div></div>`],
  Categories:['📂', () => simple('cats','Add category')],
  'Menu Items':['🍽️', () => addBtn('items','Add item') + table(['Name','Category','Price','Tags','Status','Actions'], db.items.map(i=>[esc(i.name),esc(i.cat),'₹'+i.price,esc(i.tags),i.status,actions('items',i.id)]))],
  'Digital Menu':['📖', () => `<div class="bar"><input id="q" placeholder="Search dishes" oninput="filterMenu()"><select id="t" onchange="filterMenu()"><option value="">All tags</option>${db.tags.map(t=>`<option>${esc(t.name)}</option>`).join('')}</select><button onclick="print()">Export PDF</button></div><div id="menu"></div>`],
  Pricing:['💰', () => table(['Item','Price','Discount','Final','Actions'], db.items.map(i=>[esc(i.name),'₹'+i.price,i.discount+'%','₹'+final(i),actions('items',i.id)]))],
  Inventory:['📦', () => addBtn('stock','Add ingredient') + table(['Ingredient','Quantity','Status','Actions'], db.stock.map(s=>[esc(s.name),s.qty,s.qty<=s.min?'🔴 Low':'🟢 OK',actions('stock',s.id)]))],
  'Dietary Tags':['🏷️', () => simple('tags','Add tag')],
  Analytics:['📊', () => `<div class="grid"><div class="card"><h3>Units sold (sample data)</h3>${bars(popular())}</div><div class="card"><h3>Revenue by item (₹)</h3>${bars(db.items.map(i=>[i.name,final(i)*i.sold]))}</div></div>`],
  Versions:['🕘', () => db.log.length ? table(['Version','Change','By','When'], db.log.map(l=>[l.v,esc(l.change),esc(l.by),l.at])) : 'No changes yet. Edit the menu to create a version.'],
  Reports:['📄', () => `<div class="bar"><button onclick="csv('menu')">Download menu report</button><button onclick="csv('inventory')">Download inventory report</button></div>`]
};

function filterMenu() {
  const q = $('#q').value.toLowerCase(), t = $('#t').value;
  const list = db.items.filter(i => i.name.toLowerCase().includes(q) && (!t || i.tags.split(',').map(x=>x.trim()).includes(t)));
  $('#menu').innerHTML = db.cats.map(c => {
    const found = list.filter(i => i.cat === c.name);
    return found.length ? `<h2>${esc(c.name)}</h2><div class="grid">${found.map(i=>`<div class="card">${i.image?`<img src="${esc(i.image)}" alt="${esc(i.name)}">`:''}<h3>${esc(i.name)}</h3><p>${esc(i.desc)}</p><p>${i.discount?`<s>₹${i.price}</s> `:''}<b>₹${final(i)}</b></p>${i.tags.split(',').filter(x=>x.trim()).map(x=>`<span class="tag">${esc(x.trim())}</span>`).join('')}<span class="tag">${i.status}</span></div>`).join('')}</div>` : '';
  }).join('') || 'No dishes match. Try another search.';
}
function csv(type) {
  const rows = type === 'menu'
    ? [['Name','Category','Price','Discount','Final'], ...db.items.map(i=>[i.name,i.cat,i.price,i.discount,final(i)])]
    : [['Ingredient','Quantity','Minimum'], ...db.stock.map(s=>[s.name,s.qty,s.min])];
  const text = rows.map(r=>r.map(c=>`"${String(c).replace(/"/g,'""')}"`).join(',')).join('\n');
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([text],{type:'text/csv'}));
  a.download = type + '-report.csv'; a.click();
}
function render() {
  if (!me) return;
  const name = decodeURIComponent(location.hash.slice(1)), page = pages[name] ? name : 'Dashboard';
  $('#nav').innerHTML = Object.entries(pages).map(([n,[icon]])=>`<a class="${n===page?'on':''}" href="#${encodeURIComponent(n)}">${icon} ${n}</a>`).join('');
  $('#view').innerHTML = `<h1>${page}</h1>` + pages[page][1]();
  if (page === 'Digital Menu') filterMenu();
  $('#side').classList.remove('open');
}

$('#authForm').onsubmit = e => {
  e.preventDefault();
  const d = Object.fromEntries(new FormData(e.target));
  let u = db.users.find(x => x.user === d.user);
  if (e.submitter.value === 'register') {
    if (u) return alert('That username is taken.');
    db.users.push(u = d); save();
  } else if (!u || u.pass !== d.pass) return alert('Wrong username or password.');
  me = u; $('#auth').hidden = true; $('#app').hidden = false;
  $('#who').textContent = `${u.user} - ${u.role}`;
  e.target.reset(); render();
};
$('#logout').onclick = () => location.reload();
$('#burger').onclick = () => $('#side').classList.toggle('open');
$('#dark').onclick = () => document.body.classList.toggle('dark');
window.onhashchange = render;
