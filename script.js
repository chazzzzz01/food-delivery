 const uid = ()=>Date.now().toString(36) + Math.random().toString(36).slice(2,8);

    // LocalStorage utilities
    const STORAGE_KEY = 'quickbite_menu_v1';
    function loadMenu(){
      try {
        const raw = localStorage.getItem(STORAGE_KEY);
        if(!raw) return [];
        return JSON.parse(raw);
      } catch(e) {
        console.error('Failed to parse storage', e);
        return [];
      }
    }
    function saveMenu(list){
      localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
    }

    // ---------- Initial sample data (only if empty) ----------
    const SAMPLE = [
      { id: uid(), name: 'Margherita Pizza', category: 'Pizza', price: 259.00, description: 'Classic cheese & basil', img: 'https://images.unsplash.com/photo-1601924638867-3ec53b6bbd34?q=80&w=800&auto=format&fit=crop&ixlib=rb-4.0.3&s=8d3f4b6d289f6e2e4b6a8ccb3be3b1e6' },
      { id: uid(), name: 'Cheeseburger Deluxe', category: 'Burgers', price: 179.00, description: 'Beef patty, cheddar, pickles', img: 'https://images.unsplash.com/photo-1550547660-d9450f859349?q=80&w=800&auto=format&fit=crop&ixlib=rb-4.0.3&s=0c5d0a8ab4b5d1a7c2b8a6a3314f4a6b' },
      { id: uid(), name: 'Matcha Cheesecake', category: 'Dessert', price: 129.00, description: 'Creamy matcha slice', img: '' }
    ];
    if(!localStorage.getItem(STORAGE_KEY)){
      saveMenu(SAMPLE);
    }

    // ---------- DOM refs ----------
    const menuListEl = document.getElementById('menuList');
    const statsEl = document.getElementById('stats');
    const emptyStateEl = document.getElementById('emptyState');
    const itemsListEl = document.getElementById('itemsList');

    const nameInput = document.getElementById('nameInput');
    const categoryInput = document.getElementById('categoryInput');
    const priceInput = document.getElementById('priceInput');
    const descInput = document.getElementById('descInput');
    const imgInput = document.getElementById('imgInput');

    const addItemBtn = document.getElementById('addItemBtn');
    const resetFormBtn = document.getElementById('resetFormBtn');
    const openAddBtn = document.getElementById('openAddBtn');
    const searchInput = document.getElementById('searchInput');
    const clearSearchBtn = document.getElementById('clearSearchBtn');
    const categoryFilter = document.getElementById('categoryFilter');

    const modalRoot = document.getElementById('modalRoot');

    // Load initial menu into memory
    let menu = loadMenu();

    // ---------- Render functions ----------
    function renderMenu(filter = {}) {
      // filter: { q, category }
      menuListEl.innerHTML = '';
      let filtered = menu.slice();

      if(filter.q){
        const q = filter.q.trim().toLowerCase();
        filtered = filtered.filter(it => (
          it.name.toLowerCase().includes(q) ||
          (it.description || '').toLowerCase().includes(q) ||
          (it.category || '').toLowerCase().includes(q)
        ));
      }
      if(filter.category){
        filtered = filtered.filter(it => it.category === filter.category);
      }

      statsEl.textContent = `${filtered.length} item${filtered.length !== 1 ? 's' : ''}`;

      if(filtered.length === 0){
        emptyStateEl.style.display = 'block';
      } else {
        emptyStateEl.style.display = 'none';
      }

      const template = document.getElementById('cardTemplate');

      filtered.forEach(item => {
        const node = template.content.cloneNode(true);
        const article = node.querySelector('.card');
        const thumb = node.querySelector('[data-thumb]');
        const tname = node.querySelector('[data-name]');
        const tdesc = node.querySelector('[data-desc]');
        const tprice = node.querySelector('[data-price]');
        const ttags = node.querySelector('[data-tags]');
        const editBtn = node.querySelector('[data-edit]');
        const deleteBtn = node.querySelector('[data-delete]');

        thumb.style.backgroundImage = item.img ? `url(${item.img})` : `linear-gradient(135deg,#f3f4f6,#fff)`;
        tname.textContent = item.name;
        tdesc.textContent = item.description || '';
        tprice.textContent = `₱ ${Number(item.price).toFixed(2)}`;

        // tags
        ttags.innerHTML = `<span class="tag">${item.category}</span>`;

        // edit/delete handlers
        editBtn.addEventListener('click', ()=> openEditModal(item.id));
        deleteBtn.addEventListener('click', ()=> {
          if(confirm('Delete this item?')) {
            menu = menu.filter(x => x.id !== item.id);
            saveMenu(menu);
            renderMenu({ q: searchInput.value, category: categoryFilter.value });
            renderItemsList();
          }
        });

        menuListEl.appendChild(node);
      });
    }

    function renderItemsList(){
      itemsListEl.innerHTML = '';
      if(menu.length === 0){
        itemsListEl.innerHTML = `<div class="muted center">No items yet</div>`;
        return;
      }
      menu.forEach(it => {
        const row = document.createElement('div');
        row.style.display = 'flex';
        row.style.justifyContent = 'space-between';
        row.style.alignItems = 'center';
        row.style.gap = '8px';

        const left = document.createElement('div');
        left.style.display = 'flex';
        left.style.flexDirection = 'column';
        left.innerHTML = `<strong style="font-size:14px">${it.name}</strong><span class="muted" style="font-size:12px">${it.category} • ₱ ${Number(it.price).toFixed(2)}</span>`;

        const right = document.createElement('div');
        right.style.display = 'flex';
        right.style.gap = '8px';

        const btnEdit = document.createElement('button');
        btnEdit.className = 'ghost';
        btnEdit.textContent = 'Edit';
        btnEdit.addEventListener('click', ()=> openEditModal(it.id));
        const btnDel = document.createElement('button');
        btnDel.className = 'ghost';
        btnDel.textContent = 'Delete';
        btnDel.addEventListener('click', ()=>{
          if(confirm('Delete this item?')){
            menu = menu.filter(x => x.id !== it.id);
            saveMenu(menu);
            renderMenu({ q: searchInput.value, category: categoryFilter.value });
            renderItemsList();
          }
        });

        right.appendChild(btnEdit);
        right.appendChild(btnDel);

        row.appendChild(left);
        row.appendChild(right);

        itemsListEl.appendChild(row);
      });
    }

    // ---------- CRUD actions ----------
    addItemBtn.addEventListener('click', ()=>{
      const name = nameInput.value.trim();
      const category = categoryInput.value;
      const price = parseFloat(priceInput.value || '0');
      const description = descInput.value.trim();
      const img = imgInput.value.trim();

      if(!name){
        alert('Please enter a dish name.');
        return;
      }
      if(isNaN(price) || price <= 0){
        alert('Please enter a valid price.');
        return;
      }

      const item = { id: uid(), name, category, price, description, img };
      menu.unshift(item); // newest on top
      saveMenu(menu);
      renderMenu({ q: searchInput.value, category: categoryFilter.value });
      renderItemsList();
      // reset form
      nameInput.value=''; priceInput.value=''; descInput.value=''; imgInput.value='';
      alert('Item added to menu.');
    });

    resetFormBtn.addEventListener('click', ()=>{
      nameInput.value=''; priceInput.value=''; descInput.value=''; imgInput.value='';
    });

    // ---------- Edit modal ----------
    function openEditModal(itemId){
      const it = menu.find(x => x.id === itemId);
      if(!it) return;
      modalRoot.innerHTML = `
        <div class="modal-backdrop" id="editBackdrop">
          <div class="modal" role="dialog" aria-modal="true">
            <h3 style="margin:0 0 8px 0">Edit item</h3>
            <label style="font-size:13px;color:var(--muted);margin-top:8px;">Dish name</label>
            <input id="m_name" type="text" value="${escapeHtml(it.name)}" />
            <label style="font-size:13px;color:var(--muted);margin-top:8px;">Category</label>
            <select id="m_cat">
              <option ${it.category==='Pizza'?'selected':''}>Pizza</option>
              <option ${it.category==='Burgers'?'selected':''}>Burgers</option>
              <option ${it.category==='Asian'?'selected':''}>Asian</option>
              <option ${it.category==='Dessert'?'selected':''}>Dessert</option>
              <option ${it.category==='Drinks'?'selected':''}>Drinks</option>
            </select>
            <label style="font-size:13px;color:var(--muted);margin-top:8px;">Price (₱)</label>
            <input id="m_price" type="number" value="${it.price}" />
            <label style="font-size:13px;color:var(--muted);margin-top:8px;">Description</label>
            <textarea id="m_desc">${escapeHtml(it.description || '')}</textarea>
            <label style="font-size:13px;color:var(--muted);margin-top:8px;">Image URL</label>
            <input id="m_img" type="text" value="${escapeHtml(it.img || '')}" />
            <div style="display:flex;gap:8px;justify-content:flex-end;margin-top:12px;">
              <button class="ghost" id="m_cancel">Cancel</button>
              <button class="btn" id="m_save">Save</button>
            </div>
          </div>
        </div>
      `;
      modalRoot.style.display = 'block';

      document.getElementById('m_cancel').addEventListener('click', closeModal);
      document.getElementById('editBackdrop').addEventListener('click', (e)=>{
        if(e.target.id === 'editBackdrop') closeModal();
      });

      document.getElementById('m_save').addEventListener('click', ()=>{
        const name = document.getElementById('m_name').value.trim();
        const category = document.getElementById('m_cat').value;
        const price = parseFloat(document.getElementById('m_price').value || '0');
        const description = document.getElementById('m_desc').value.trim();
        const img = document.getElementById('m_img').value.trim();

        if(!name){ alert('Please enter a dish name.'); return; }
        if(isNaN(price) || price <= 0){ alert('Please enter a valid price.'); return; }

        // update item
        const idx = menu.findIndex(x => x.id === itemId);
        if(idx !== -1){
          menu[idx] = { ...menu[idx], name, category, price, description, img };
          saveMenu(menu);
          renderMenu({ q: searchInput.value, category: categoryFilter.value });
          renderItemsList();
          closeModal();
          alert('Item updated.');
        }
      });
    }
    function closeModal(){
      modalRoot.innerHTML = '';
      modalRoot.style.display = 'none';
    }

    // simple escape to avoid injection in value strings
    function escapeHtml(str){
      return (str+'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&#39;');
    }

    // ---------- Search & filters ----------
    function applyFilters(){
      const q = searchInput.value;
      const category = categoryFilter.value;
      renderMenu({ q, category });
    }
    searchInput.addEventListener('input', applyFilters);
    categoryFilter.addEventListener('change', applyFilters);
    clearSearchBtn.addEventListener('click', ()=>{
      searchInput.value=''; categoryFilter.value='';
      applyFilters();
    });

    // open add button focuses the right-side name field
    openAddBtn.addEventListener('click', ()=> {
      nameInput.focus();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });

    // ---------- Initial render ----------
    function init(){
      menu = loadMenu();
      renderMenu({});
      renderItemsList();
    }
    init();

    // Keyboard shortcut: press "n" to focus new item name
    window.addEventListener('keydown', (e)=>{
      if(e.key === 'n' && document.activeElement.tagName.toLowerCase() !== 'input' && document.activeElement.tagName.toLowerCase() !== 'textarea'){
        nameInput.focus();
        e.preventDefault();
      }
    });

    // Expose for debugging (optional)
    window.quickBite = {
      get menu(){ return menu; },
      reload(){ menu = loadMenu(); renderMenu({ q: searchInput.value, category: categoryFilter.value }); renderItemsList(); }
    };