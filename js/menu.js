/* ---------------- MENU PAGE ----------------
   thanksgiving.html reuses this script with THANKSGIVING_MENU. */
const IS_THANKSGIVING_PAGE = document.body.classList.contains('page-thanksgiving');
const PAGE_MENU = IS_THANKSGIVING_PAGE ? THANKSGIVING_MENU : MENU;
const PAGE_CATEGORIES = ["All", ...new Set(PAGE_MENU.map(m=>m.cat))];
let activeCat = "All";
let searchTerm = "";

function renderCatPills(){
  document.getElementById('catPills').innerHTML = PAGE_CATEGORIES.map(c=>
    `<button class="pill ${c===activeCat?'active':''}" onclick="setCat('${c}')">${c}</button>`
  ).join('');
}
function setCat(c){
  activeCat = c;
  renderCatPills();
  renderMenuList();
}

function setSearch(term){
  searchTerm = term;
  renderMenuList();
}

let renderedItems = [];

function renderMenuList(){
  const q = searchTerm.trim().toLowerCase();
  const items = PAGE_MENU.filter(m=>
    (activeCat==="All" || m.cat===activeCat) &&
    (!q || [m.name, ...(m.mix||[]).map(p=>p[0])].some(n=>n.toLowerCase().includes(q)))
  );
  renderedItems = items;
  const emptyEl = document.getElementById('menuEmpty');
  if(emptyEl) emptyEl.classList.toggle('hidden', items.length>0);
  document.getElementById('menuList').innerHTML = items.map((m,i)=>{
    const id = 'item_'+i;
    if(m.mix) return mixItemHtml(m, i, id);
    const sizesHtml = m.sizes.map((s,si)=>{
      const serves = servesFor(s[0]);
      return `
      <label class="size-row" for="${id}_${si}">
        <span><input type="radio" name="${id}_size" id="${id}_${si}" value="${si}" ${si===0?'checked':''} onchange="updateItemPrice('${id}')"> ${s[0]}${serves?' <span class="serves">'+serves+'</span>':''}</span>
        <span class="size-price">${money(s[1])}</span>
      </label>
    `;}).join('');
    const proteinsHtml = m.proteins ? `
      <div class="protein-group">
        <span class="protein-group-label">Protein:</span>
        <div class="protein-options">
          ${m.proteins.map((p,pi)=>`
            <label class="protein-pick" for="${id}_protein_${pi}">
              <input type="radio" name="${id}_protein" id="${id}_protein_${pi}" value="${pi}" data-add="${p[1]}" ${pi===0?'checked':''} onchange="updateItemPrice('${id}')"> ${p[0]}${p[1]?' (+'+money(p[1])+')':''}
            </label>
          `).join('')}
        </div>
      </div>
    ` : '';
    const minQty = m.minQty || 1;
    return `
      <div class="menu-item">
        ${dishImg(m.name, i, 'menu-item-photo', m.img)}
        <div class="menu-item-top">
          <h4>${m.name}</h4>
          <span class="cat-label">${m.cat}</span>
        </div>
        ${m.addons ? `<div class="addons">Add-ons available: ${m.addons}</div>` : ''}
        <div>${sizesHtml}</div>
        ${proteinsHtml}
        <div class="qty-add-row">
          <div class="qty-box">
            <button onclick="changeQty('${id}', -1, ${minQty})">−</button>
            <span id="${id}_qty">${minQty}</span>
            <button onclick="changeQty('${id}', 1, ${minQty})">+</button>
          </div>
          <button class="add-btn" onclick="addFromMenu('${id}', ${i}, ${minQty})">${PLUS_ICON}Add · <span id="${id}_price">${money(m.sizes[0][1]*minQty)}</span></button>
        </div>
      </div>
    `;
  }).join('');
}

function mixItemHtml(m, i, id){
  const rows = m.mix.map(([name, price], pi)=>`
    <div class="mix-row">
      <span>${name} <span class="size-price">${money(price)} each</span></span>
      <div class="qty-box">
        <button onclick="changeMixQty('${id}', ${i}, ${pi}, -1)">−</button>
        <span id="${id}_mix_${pi}">0</span>
        <button onclick="changeMixQty('${id}', ${i}, ${pi}, 1)">+</button>
      </div>
    </div>
  `).join('');
  return `
    <div class="menu-item">
      ${dishImg(m.name, i, 'menu-item-photo', m.img)}
      <div class="menu-item-top">
        <h4>${m.name}</h4>
        <span class="cat-label">${m.cat}</span>
      </div>
      <div class="addons">Mix and match any way you like — minimum ${m.minQty} pieces in total.</div>
      <div>${rows}</div>
      <div class="qty-add-row">
        <span class="mix-count" id="${id}_mixcount">0 of ${m.minQty} pieces</span>
        <button class="add-btn" id="${id}_mixbtn" disabled onclick="addMixFromMenu('${id}', ${i})">${PLUS_ICON}Add · <span id="${id}_price">${money(0)}</span></button>
      </div>
    </div>
  `;
}

function mixCounts(id, m){
  return m.mix.map((_, pi)=>parseInt(document.getElementById(`${id}_mix_${pi}`).textContent));
}

function changeMixQty(id, itemIndex, pieceIndex, delta){
  const m = renderedItems[itemIndex];
  const el = document.getElementById(`${id}_mix_${pieceIndex}`);
  el.textContent = Math.max(0, parseInt(el.textContent) + delta);
  const counts = mixCounts(id, m);
  const total = counts.reduce((s,n)=>s+n, 0);
  const price = counts.reduce((s,n,pi)=>s + n*m.mix[pi][1], 0);
  const short = m.minQty - total;
  const countEl = document.getElementById(id+'_mixcount');
  countEl.textContent = short > 0 ? `${total} of ${m.minQty} pieces — add ${short} more` : `${total} pieces`;
  countEl.classList.toggle('ready', short <= 0);
  document.getElementById(id+'_mixbtn').disabled = short > 0;
  document.getElementById(id+'_price').textContent = money(price);
}

function addMixFromMenu(id, itemIndex){
  const m = renderedItems[itemIndex];
  const counts = mixCounts(id, m);
  const total = counts.reduce((s,n)=>s+n, 0);
  if(total < m.minQty) return;
  const sizeLabel = m.mix.map(([name], pi)=>counts[pi] ? `${counts[pi]} ${name}` : '').filter(Boolean).join(' + ');
  const price = counts.reduce((s,n,pi)=>s + n*m.mix[pi][1], 0);
  addToCart(m.name, sizeLabel, price, 1, IS_THANKSGIVING_PAGE);
}

function updateItemPrice(id){
  const qty = parseInt(document.getElementById(id+'_qty').textContent);
  const checked = document.querySelector(`input[name="${id}_size"]:checked`);
  const row = checked.closest('.size-row');
  const priceText = row.querySelector('.size-price').textContent.replace('$','');
  let unitPrice = parseFloat(priceText);
  const checkedProtein = document.querySelector(`input[name="${id}_protein"]:checked`);
  if(checkedProtein) unitPrice += parseFloat(checkedProtein.dataset.add || 0);
  document.getElementById(id+'_price').textContent = money(unitPrice*qty);
}

function changeQty(id, delta, min){
  const el = document.getElementById(id+'_qty');
  let val = parseInt(el.textContent) + delta;
  if(val < min) val = min;
  el.textContent = val;
  updateItemPrice(id);
}

function addFromMenu(id, itemIndex, minQty){
  const m = renderedItems[itemIndex];
  const checked = document.querySelector(`input[name="${id}_size"]:checked`);
  const sizeIdx = parseInt(checked.value);
  const qty = parseInt(document.getElementById(id+'_qty').textContent);
  let sizeLabel = m.sizes[sizeIdx][0];
  let price = m.sizes[sizeIdx][1];
  if(m.proteins){
    const checkedProtein = document.querySelector(`input[name="${id}_protein"]:checked`);
    const protein = m.proteins[parseInt(checkedProtein.value)];
    sizeLabel += ' — ' + protein[0];
    price += protein[1];
  }
  addToCart(m.name, sizeLabel, price, qty, IS_THANKSGIVING_PAGE);
}

document.addEventListener('DOMContentLoaded', ()=>{
  if(IS_THANKSGIVING_PAGE && !thanksgivingOpen()){
    document.getElementById('tgOrdering').classList.add('hidden');
    document.getElementById('tgClosed').classList.remove('hidden');
    return;
  }
  const tgCallout = document.getElementById('tgCallout');
  if(tgCallout && thanksgivingOpen()) tgCallout.classList.remove('hidden');
  renderCatPills();
  renderMenuList();
  renderPickupNotes();
});
