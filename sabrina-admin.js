/* Painel Admin Completo — Sabrina Revendedora (Modelo taliamartinsrevenda)
 * Entrada escondida embaixo da logo. Todos os 11 módulos persistidos em localStorage.
 */
(function () {
  'use strict';

  var DB_KEY = 'sabrina_gestao_db_v1';
  var PASS_KEY = 'sabrina_admin_pass_v1';
  var LOCK_KEY = 'sabrina_admin_lock_v1';
  var DEFAULT_PASS = 'sabrina2026';
  var MASTER_KEY = 'SABRINA-MASTER-2026';

  if (!localStorage.getItem(PASS_KEY)) {
    localStorage.setItem(PASS_KEY, DEFAULT_PASS);
  }

  function esc(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function brl(v) {
    return Number(v || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
  }

  function uid() {
    return Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  }

  function seedFromVitrine() {
    var items = [];
    document.querySelectorAll('#vitrine .kit:not(.clone)').forEach(function (el) {
      var title = el.querySelector('h3') ? el.querySelector('h3').textContent.trim() : 'Produto';
      var brand = el.querySelector('.kit-label') ? el.querySelector('.kit-label').textContent.trim() : 'O Boticário';
      var desc = el.querySelector('p:not(.kit-label)') ? el.querySelector('p:not(.kit-label)').textContent.trim() : '';
      var img = el.querySelector('img') ? el.querySelector('img').getAttribute('src') : '';
      items.push({
        id: uid(),
        name: title,
        brand: brand,
        desc: desc,
        img: img,
        cost: 65,
        price: 119.9,
        stock: 5
      });
    });
    return items;
  }

  function loadDB() {
    try {
      var raw = localStorage.getItem(DB_KEY);
      if (raw) return JSON.parse(raw);
    } catch (e) {}
    var initial = {
      products: seedFromVitrine(),
      customers: [
        { id: uid(), name: 'Cliente Exemplo', phone: '', notes: 'Prefere florais amadeirados' }
      ],
      orders: [],
      boletos: [],
      transactions: [],
      tasks: [
        { id: uid(), text: 'Conferir lançamentos do ciclo O Boticário & Eudora', done: false },
        { id: uid(), text: 'Responder pedidos pendentes no WhatsApp', done: false }
      ]
    };
    localStorage.setItem(DB_KEY, JSON.stringify(initial));
    return initial;
  }

  function saveDB(db) {
    localStorage.setItem(DB_KEY, JSON.stringify(db));
  }

  var TABS = [
    { id: 'dashboard', label: '📊 Visão Geral' },
    { id: 'catalogo', label: '📖 Catálogo' },
    { id: 'estoque', label: '📦 Estoque' },
    { id: 'pedidos', label: '🛍️ Pedidos' },
    { id: 'clientes', label: '👥 Clientes' },
    { id: 'tarefas', label: '✅ Tarefas' },
    { id: 'financeiro', label: '💰 Financeiro' },
    { id: 'boletos', label: '📄 Boletos' },
    { id: 'calculadora', label: '🧮 Calculadora' },
    { id: 'relatorios', label: '📈 Relatórios' },
    { id: 'config', label: '⚙️ Configurações' }
  ];

  function createOverlay() {
    var el = document.createElement('div');
    el.id = 'sabrinaAdminOverlay';
    el.className = 'sadm-overlay sadm-hidden';
    el.setAttribute('role', 'dialog');
    el.setAttribute('aria-modal', 'true');
    el.innerHTML =
      '<div id="sadmLoginWrap" class="sadm-login-wrap">' +
        '<div class="sadm-login-card">' +
          '<span class="sadm-login-badge">Painel de Gestão</span>' +
          '<h3 class="sadm-login-title">Sabrina Revendedora</h3>' +
          '<p class="sadm-login-sub">Gerencie catálogo, estoque, clientes, pedidos, boletos e financeiro em um só lugar.</p>' +
          '<form id="sadmLoginForm" style="display:flex;flex-direction:column;gap:12px">' +
            '<input id="sadmPassInput" class="sadm-input" type="password" required placeholder="Senha de acesso" />' +
            '<p id="sadmLoginMsg" class="sadm-msg"></p>' +
            '<button type="submit" class="sadm-btn">Entrar no Painel</button>' +
            '<div style="display:flex;justify-content:space-between;align-items:center;margin-top:4px">' +
              '<button type="button" id="sadmShowRec" style="background:none;border:none;color:#6b5d54;font-size:12px;text-decoration:underline;cursor:pointer">Esqueci a senha</button>' +
              '<button type="button" id="sadmCloseLogin" style="background:none;border:none;color:#6b5d54;font-size:12px;cursor:pointer">Voltar ao site ✕</button>' +
            '</div>' +
          '</form>' +
          '<form id="sadmRecForm" class="sadm-hidden" style="display:flex;flex-direction:column;gap:10px;margin-top:16px;padding-top:16px;border-top:1px solid #eadfd2">' +
            '<input id="sadmRecKey" class="sadm-input" type="text" required placeholder="Chave Mestra (SABRINA-MASTER-2026)" />' +
            '<input id="sadmRecNew" class="sadm-input" type="password" required minlength="6" placeholder="Nova senha (mín. 6 caracteres)" />' +
            '<button type="submit" class="sadm-btn">Redefinir Senha</button>' +
          '</form>' +
        '</div>' +
      '</div>' +
      '<div id="sadmShell" class="sadm-shell sadm-hidden">' +
        '<aside class="sadm-sidebar">' +
          '<div class="sadm-side-head">' +
            '<small>Gestão Multimarcas</small>' +
            '<strong>Sabrina Sousa</strong>' +
          '</div>' +
          '<nav class="sadm-nav" id="sadmSideNav"></nav>' +
        '</aside>' +
        '<div class="sadm-main">' +
          '<header class="sadm-topbar">' +
            '<h2 id="sadmPageTitle">Visão Geral</h2>' +
            '<div style="display:flex;gap:8px;align-items:center">' +
              '<button type="button" id="sadmBackSite" class="sadm-btn sadm-btn-outline">Ver Site</button>' +
              '<button type="button" id="sadmLogout" class="sadm-btn sadm-btn-danger">Sair</button>' +
            '</div>' +
          '</header>' +
          '<div class="sadm-mobile-tabs" id="sadmMobileNav"></div>' +
          '<div class="sadm-content" id="sadmContent"></div>' +
        '</div>' +
      '</div>';
    document.body.appendChild(el);
    return el;
  }

  function init() {
    var trigger = document.getElementById('sabrinaAdminTrigger');
    if (!trigger) return;

    var overlay = createOverlay();
    var loginWrap = document.getElementById('sadmLoginWrap');
    var shell = document.getElementById('sadmShell');
    var loginForm = document.getElementById('sadmLoginForm');
    var recForm = document.getElementById('sadmRecForm');
    var loginMsg = document.getElementById('sadmLoginMsg');
    var content = document.getElementById('sadmContent');
    var pageTitle = document.getElementById('sadmPageTitle');
    var activeTab = 'dashboard';

    function openAdmin() {
      overlay.classList.remove('sadm-hidden');
    }
    function closeAdmin() {
      overlay.classList.add('sadm-hidden');
    }

    trigger.addEventListener('click', function (e) {
      e.preventDefault();
      e.stopPropagation();
      openAdmin();
    });
    document.getElementById('sadmCloseLogin').addEventListener('click', closeAdmin);
    document.getElementById('sadmBackSite').addEventListener('click', closeAdmin);
    document.getElementById('sadmShowRec').addEventListener('click', function () {
      recForm.classList.toggle('sadm-hidden');
    });

    loginForm.addEventListener('submit', function (e) {
      e.preventDefault();
      var lock = JSON.parse(localStorage.getItem(LOCK_KEY) || '{"count":0,"until":0}');
      if (Date.now() < lock.until) {
        loginMsg.textContent = 'Bloqueado por 15 minutos após 5 tentativas.';
        return;
      }
      var val = document.getElementById('sadmPassInput').value;
      var saved = localStorage.getItem(PASS_KEY) || DEFAULT_PASS;
      if (val === saved) {
        localStorage.removeItem(LOCK_KEY);
        loginMsg.textContent = '';
        loginWrap.classList.add('sadm-hidden');
        shell.classList.remove('sadm-hidden');
        renderNav();
        renderPage();
      } else {
        lock.count = (lock.count || 0) + 1;
        if (lock.count >= 5) {
          lock.until = Date.now() + 15 * 60 * 1000;
          loginMsg.textContent = '5 erros consecutivos. Bloqueado por 15 min.';
        } else {
          loginMsg.textContent = 'Senha incorreta. Restam ' + (5 - lock.count) + ' tentativas.';
        }
        localStorage.setItem(LOCK_KEY, JSON.stringify(lock));
      }
    });

    recForm.addEventListener('submit', function (e) {
      e.preventDefault();
      if (document.getElementById('sadmRecKey').value.trim() !== MASTER_KEY) {
        loginMsg.textContent = 'Chave mestra inválida.';
        return;
      }
      localStorage.setItem(PASS_KEY, document.getElementById('sadmRecNew').value);
      localStorage.removeItem(LOCK_KEY);
      loginMsg.style.color = '#166534';
      loginMsg.textContent = 'Senha redefinida com sucesso!';
      recForm.classList.add('sadm-hidden');
    });

    document.getElementById('sadmLogout').addEventListener('click', function () {
      shell.classList.add('sadm-hidden');
      loginWrap.classList.remove('sadm-hidden');
      document.getElementById('sadmPassInput').value = '';
    });

    function renderNav() {
      var side = document.getElementById('sadmSideNav');
      var mob = document.getElementById('sadmMobileNav');
      var html = TABS.map(function (t) {
        return '<button type="button" class="sadm-nav-btn ' + (t.id === activeTab ? 'active' : '') + '" data-tab="' + t.id + '">' + t.label + '</button>';
      }).join('');
      side.innerHTML = html;
      mob.innerHTML = html;
      [side, mob].forEach(function (container) {
        container.querySelectorAll('[data-tab]').forEach(function (b) {
          b.addEventListener('click', function () {
            activeTab = b.getAttribute('data-tab');
            var found = TABS.find(function (t) { return t.id === activeTab; });
            pageTitle.textContent = found ? found.label.replace(/^[^\s]+\s/, '') : '';
            renderNav();
            renderPage();
          });
        });
      });
    }

    function renderPage() {
      var db = loadDB();
      if (activeTab === 'dashboard') {
        var totalIn = db.transactions.filter(function (t) { return t.type === 'in'; }).reduce(function (a, b) { return a + Number(b.amount || 0); }, 0);
        var totalOut = db.transactions.filter(function (t) { return t.type === 'out'; }).reduce(function (a, b) { return a + Number(b.amount || 0); }, 0);
        var openOrders = db.orders.filter(function (o) { return o.status !== 'Entregue'; }).length;
        var lowStock = db.products.filter(function (p) { return Number(p.stock) <= 2; }).length;
        var openBoletos = db.boletos.filter(function (b) { return !b.paid; }).reduce(function (a, b) { return a + Number(b.amount || 0); }, 0);

        content.innerHTML =
          '<div class="sadm-kpi-grid">' +
            '<div class="sadm-kpi"><small>Entradas</small><strong>' + brl(totalIn) + '</strong></div>' +
            '<div class="sadm-kpi"><small>Saldo Líquido</small><strong>' + brl(totalIn - totalOut) + '</strong></div>' +
            '<div class="sadm-kpi"><small>Pedidos em Aberto</small><strong>' + openOrders + '</strong></div>' +
            '<div class="sadm-kpi"><small>Boletos a Pagar</small><strong>' + brl(openBoletos) + '</strong></div>' +
            '<div class="sadm-kpi"><small>Produtos no Catálogo</small><strong>' + db.products.length + '</strong></div>' +
            '<div class="sadm-kpi"><small>Estoque Baixo (≤2)</small><strong>' + lowStock + '</strong></div>' +
          '</div>' +
          '<div class="sadm-card"><h3>Atalhos Rápidos</h3><div style="display:flex;flex-wrap:wrap;gap:10px">' +
            '<button class="sadm-btn" data-jump="pedidos">+ Novo Pedido</button>' +
            '<button class="sadm-btn sadm-btn-outline" data-jump="catalogo">+ Novo Produto</button>' +
            '<button class="sadm-btn sadm-btn-outline" data-jump="clientes">+ Novo Cliente</button>' +
            '<button class="sadm-btn sadm-btn-outline" data-jump="calculadora">Abrir Calculadora</button>' +
          '</div></div>';
        content.querySelectorAll('[data-jump]').forEach(function (b) {
          b.addEventListener('click', function () {
            activeTab = b.getAttribute('data-jump');
            renderNav();
            renderPage();
          });
        });
      } else if (activeTab === 'catalogo') {
        content.innerHTML =
          '<div class="sadm-card"><h3>Adicionar Produto ao Catálogo</h3>' +
            '<form id="sadmProdForm">' +
              '<div class="sadm-form-grid">' +
                '<input id="pName" class="sadm-input" required placeholder="Nome do produto" />' +
                '<select id="pBrand" class="sadm-select"><option>O Boticário</option><option>Eudora</option><option>Quem disse Berenice?</option><option>O.U.I</option><option>Sasa\'s Crochê</option></select>' +
                '<input id="pCost" class="sadm-input" type="number" step="0.01" placeholder="Custo (R$)" />' +
                '<input id="pPrice" class="sadm-input" type="number" step="0.01" required placeholder="Venda (R$)" />' +
                '<input id="pStock" class="sadm-input" type="number" value="5" placeholder="Estoque" />' +
              '</div>' +
              '<button type="submit" class="sadm-btn">Salvar Produto</button>' +
            '</form>' +
          '</div>' +
          '<div class="sadm-card"><h3>Produtos (' + db.products.length + ')</h3><div class="sadm-table-wrap"><table class="sadm-table"><thead><tr><th>Produto</th><th>Marca</th><th>Venda</th><th>Estoque</th><th></th></tr></thead><tbody>' +
          db.products.map(function (p) {
            return '<tr><td><strong>' + esc(p.name) + '</strong></td><td>' + esc(p.brand) + '</td><td>' + brl(p.price) + '</td><td>' + p.stock + '</td><td><button class="sadm-btn sadm-btn-danger" data-del-prod="' + p.id + '">Excluir</button></td></tr>';
          }).join('') +
          '</tbody></table></div></div>';

        document.getElementById('sadmProdForm').addEventListener('submit', function (e) {
          e.preventDefault();
          db.products.unshift({
            id: uid(),
            name: document.getElementById('pName').value.trim(),
            brand: document.getElementById('pBrand').value,
            cost: Number(document.getElementById('pCost').value || 0),
            price: Number(document.getElementById('pPrice').value || 0),
            stock: Number(document.getElementById('pStock').value || 0)
          });
          saveDB(db);
          renderPage();
        });
        content.querySelectorAll('[data-del-prod]').forEach(function (b) {
          b.addEventListener('click', function () {
            db.products = db.products.filter(function (p) { return p.id !== b.getAttribute('data-del-prod'); });
            saveDB(db);
            renderPage();
          });
        });
      } else if (activeTab === 'estoque') {
        content.innerHTML =
          '<div class="sadm-card"><h3>Controle de Estoque</h3><div class="sadm-table-wrap"><table class="sadm-table"><thead><tr><th>Produto</th><th>Marca</th><th>Qtd</th><th>Ajustar</th></tr></thead><tbody>' +
          db.products.map(function (p) {
            return '<tr><td>' + esc(p.name) + '</td><td>' + esc(p.brand) + '</td><td><span class="sadm-badge ' + (p.stock <= 2 ? 'warn' : 'ok') + '">' + p.stock + ' un</span></td>' +
              '<td style="display:flex;gap:6px"><button class="sadm-btn sadm-btn-outline" data-stk="-1" data-id="' + p.id + '">-</button><button class="sadm-btn sadm-btn-outline" data-stk="1" data-id="' + p.id + '">+</button></td></tr>';
          }).join('') +
          '</tbody></table></div></div>';
        content.querySelectorAll('[data-stk]').forEach(function (b) {
          b.addEventListener('click', function () {
            var delta = Number(b.getAttribute('data-stk'));
            var prod = db.products.find(function (p) { return p.id === b.getAttribute('data-id'); });
            if (prod) {
              prod.stock = Math.max(0, Number(prod.stock || 0) + delta);
              saveDB(db);
              renderPage();
            }
          });
        });
      } else if (activeTab === 'pedidos') {
        content.innerHTML =
          '<div class="sadm-card"><h3>Novo Pedido</h3><form id="sadmOrdForm"><div class="sadm-form-grid">' +
            '<input id="oCust" class="sadm-input" required placeholder="Nome da cliente" />' +
            '<input id="oItems" class="sadm-input" required placeholder="Produtos do pedido" />' +
            '<input id="oTotal" class="sadm-input" type="number" step="0.01" required placeholder="Valor total (R$)" />' +
            '<select id="oStatus" class="sadm-select"><option>Pendente</option><option>Separado</option><option>Entregue</option></select>' +
          '</div><button type="submit" class="sadm-btn">Registrar Pedido</button></form></div>' +
          '<div class="sadm-card"><h3>Pedidos (' + db.orders.length + ')</h3><div class="sadm-table-wrap"><table class="sadm-table"><thead><tr><th>Cliente</th><th>Itens</th><th>Total</th><th>Status</th><th></th></tr></thead><tbody>' +
          (db.orders.length ? db.orders.map(function (o) {
            return '<tr><td><strong>' + esc(o.customer) + '</strong></td><td>' + esc(o.items) + '</td><td>' + brl(o.total) + '</td><td><span class="sadm-badge ' + (o.status === 'Entregue' ? 'ok' : 'warn') + '">' + esc(o.status) + '</span></td>' +
              '<td><button class="sadm-btn sadm-btn-outline" data-toggle-ord="' + o.id + '">Avançar</button></td></tr>';
          }).join('') : '<tr><td colspan="5" style="color:#8a786c">Nenhum pedido registrado ainda.</td></tr>') +
          '</tbody></table></div></div>';
        document.getElementById('sadmOrdForm').addEventListener('submit', function (e) {
          e.preventDefault();
          var total = Number(document.getElementById('oTotal').value || 0);
          var cust = document.getElementById('oCust').value.trim();
          db.orders.unshift({
            id: uid(),
            customer: cust,
            items: document.getElementById('oItems').value.trim(),
            total: total,
            status: document.getElementById('oStatus').value,
            date: new Date().toLocaleDateString('pt-BR')
          });
          db.transactions.unshift({ id: uid(), type: 'in', desc: 'Pedido · ' + cust, amount: total, date: new Date().toLocaleDateString('pt-BR') });
          saveDB(db);
          renderPage();
        });
        content.querySelectorAll('[data-toggle-ord]').forEach(function (b) {
          b.addEventListener('click', function () {
            var ord = db.orders.find(function (o) { return o.id === b.getAttribute('data-toggle-ord'); });
            if (!ord) return;
            ord.status = ord.status === 'Pendente' ? 'Separado' : 'Entregue';
            saveDB(db);
            renderPage();
          });
        });
      } else if (activeTab === 'clientes') {
        content.innerHTML =
          '<div class="sadm-card"><h3>Cadastrar Cliente</h3><form id="sadmCustForm"><div class="sadm-form-grid">' +
            '<input id="cName" class="sadm-input" required placeholder="Nome completo" />' +
            '<input id="cPhone" class="sadm-input" placeholder="WhatsApp (ex: 38999999999)" />' +
            '<input id="cNotes" class="sadm-input" placeholder="Preferências / Notas" />' +
          '</div><button type="submit" class="sadm-btn">Salvar Cliente</button></form></div>' +
          '<div class="sadm-card"><h3>Carteira de Clientes (' + db.customers.length + ')</h3><div class="sadm-table-wrap"><table class="sadm-table"><thead><tr><th>Nome</th><th>WhatsApp</th><th>Notas</th><th></th></tr></thead><tbody>' +
          db.customers.map(function (c) {
            var cleanPhone = (c.phone || '').replace(/\D/g, '');
            var waBtn = cleanPhone ? '<a class="sadm-btn sadm-btn-outline" target="_blank" rel="noopener" href="https://wa.me/55' + cleanPhone + '">WhatsApp</a>' : '';
            return '<tr><td><strong>' + esc(c.name) + '</strong></td><td>' + esc(c.phone || '—') + '</td><td>' + esc(c.notes || '—') + '</td><td>' + waBtn + '</td></tr>';
          }).join('') +
          '</tbody></table></div></div>';
        document.getElementById('sadmCustForm').addEventListener('submit', function (e) {
          e.preventDefault();
          db.customers.unshift({
            id: uid(),
            name: document.getElementById('cName').value.trim(),
            phone: document.getElementById('cPhone').value.trim(),
            notes: document.getElementById('cNotes').value.trim()
          });
          saveDB(db);
          renderPage();
        });
      } else if (activeTab === 'tarefas') {
        content.innerHTML =
          '<div class="sadm-card"><h3>Nova Tarefa</h3><form id="sadmTaskForm" style="display:flex;gap:10px">' +
            '<input id="tText" class="sadm-input" required placeholder="Ex: Cobrar parcela, enviar revista..." />' +
            '<button type="submit" class="sadm-btn">Adicionar</button>' +
          '</form></div>' +
          '<div class="sadm-card"><h3>Lista de Tarefas</h3>' +
          db.tasks.map(function (t) {
            return '<div style="display:flex;align-items:center;justify-content:space-between;padding:10px 0;border-bottom:1px solid #f0e8de">' +
              '<label style="display:flex;align-items:center;gap:10px;cursor:pointer"><input type="checkbox" data-task="' + t.id + '" ' + (t.done ? 'checked' : '') + ' /> <span style="' + (t.done ? 'text-decoration:line-through;color:#8a786c' : '') + '">' + esc(t.text) + '</span></label>' +
              '<button class="sadm-btn sadm-btn-danger" data-del-task="' + t.id + '">✕</button>' +
            '</div>';
          }).join('') +
          '</div>';
        document.getElementById('sadmTaskForm').addEventListener('submit', function (e) {
          e.preventDefault();
          db.tasks.unshift({ id: uid(), text: document.getElementById('tText').value.trim(), done: false });
          saveDB(db);
          renderPage();
        });
        content.querySelectorAll('[data-task]').forEach(function (chk) {
          chk.addEventListener('change', function () {
            var tk = db.tasks.find(function (t) { return t.id === chk.getAttribute('data-task'); });
            if (tk) { tk.done = chk.checked; saveDB(db); renderPage(); }
          });
        });
        content.querySelectorAll('[data-del-task]').forEach(function (b) {
          b.addEventListener('click', function () {
            db.tasks = db.tasks.filter(function (t) { return t.id !== b.getAttribute('data-del-task'); });
            saveDB(db);
            renderPage();
          });
        });
      } else if (activeTab === 'financeiro') {
        content.innerHTML =
          '<div class="sadm-card"><h3>Lançamento Financeiro</h3><form id="sadmFinForm"><div class="sadm-form-grid">' +
            '<select id="fType" class="sadm-select"><option value="in">Entrada (Venda)</option><option value="out">Saída (Despesa/Boleto)</option></select>' +
            '<input id="fDesc" class="sadm-input" required placeholder="Descrição" />' +
            '<input id="fAmt" class="sadm-input" type="number" step="0.01" required placeholder="Valor (R$)" />' +
          '</div><button type="submit" class="sadm-btn">Lançar</button></form></div>' +
          '<div class="sadm-card"><h3>Movimentações</h3><div class="sadm-table-wrap"><table class="sadm-table"><thead><tr><th>Data</th><th>Descrição</th><th>Tipo</th><th>Valor</th></tr></thead><tbody>' +
          (db.transactions.length ? db.transactions.map(function (t) {
            return '<tr><td>' + esc(t.date || '—') + '</td><td>' + esc(t.desc) + '</td><td><span class="sadm-badge ' + (t.type === 'in' ? 'ok' : 'warn') + '">' + (t.type === 'in' ? 'Entrada' : 'Saída') + '</span></td><td>' + brl(t.amount) + '</td></tr>';
          }).join('') : '<tr><td colspan="4" style="color:#8a786c">Sem lançamentos ainda.</td></tr>') +
          '</tbody></table></div></div>';
        document.getElementById('sadmFinForm').addEventListener('submit', function (e) {
          e.preventDefault();
          db.transactions.unshift({
            id: uid(),
            type: document.getElementById('fType').value,
            desc: document.getElementById('fDesc').value.trim(),
            amount: Number(document.getElementById('fAmt').value || 0),
            date: new Date().toLocaleDateString('pt-BR')
          });
          saveDB(db);
          renderPage();
        });
      } else if (activeTab === 'boletos') {
        content.innerHTML =
          '<div class="sadm-card"><h3>Cadastrar Boleto</h3><form id="sadmBolForm"><div class="sadm-form-grid">' +
            '<input id="bBrand" class="sadm-input" required placeholder="Marca / Fornecedor" />' +
            '<input id="bDue" class="sadm-input" type="date" required />' +
            '<input id="bAmt" class="sadm-input" type="number" step="0.01" required placeholder="Valor (R$)" />' +
          '</div><button type="submit" class="sadm-btn">Salvar Boleto</button></form></div>' +
          '<div class="sadm-card"><h3>Boletos</h3><div class="sadm-table-wrap"><table class="sadm-table"><thead><tr><th>Fornecedor</th><th>Vencimento</th><th>Valor</th><th>Status</th><th></th></tr></thead><tbody>' +
          (db.boletos.length ? db.boletos.map(function (b) {
            return '<tr><td><strong>' + esc(b.brand) + '</strong></td><td>' + esc(b.due) + '</td><td>' + brl(b.amount) + '</td><td><span class="sadm-badge ' + (b.paid ? 'ok' : 'warn') + '">' + (b.paid ? 'Pago' : 'Em aberto') + '</span></td>' +
              '<td><button class="sadm-btn sadm-btn-outline" data-pay-bol="' + b.id + '">' + (b.paid ? 'Reabrir' : 'Marcar Pago') + '</button></td></tr>';
          }).join('') : '<tr><td colspan="5" style="color:#8a786c">Nenhum boleto cadastrado.</td></tr>') +
          '</tbody></table></div></div>';
        document.getElementById('sadmBolForm').addEventListener('submit', function (e) {
          e.preventDefault();
          db.boletos.unshift({
            id: uid(),
            brand: document.getElementById('bBrand').value.trim(),
            due: document.getElementById('bDue').value,
            amount: Number(document.getElementById('bAmt').value || 0),
            paid: false
          });
          saveDB(db);
          renderPage();
        });
        content.querySelectorAll('[data-pay-bol]').forEach(function (b) {
          b.addEventListener('click', function () {
            var bol = db.boletos.find(function (x) { return x.id === b.getAttribute('data-pay-bol'); });
            if (bol) { bol.paid = !bol.paid; saveDB(db); renderPage(); }
          });
        });
      } else if (activeTab === 'calculadora') {
        content.innerHTML =
          '<div class="sadm-card"><h3>Calculadora de Lucro da Revendedora</h3>' +
            '<div class="sadm-form-grid">' +
              '<div><label style="font-size:12px;color:#6b5d54">Preço Revista (R$)</label><input id="calcRev" class="sadm-input" type="number" step="0.01" value="100" /></div>' +
              '<div><label style="font-size:12px;color:#6b5d54">Desconto / Comissão (%)</label><input id="calcPct" class="sadm-input" type="number" step="1" value="30" /></div>' +
              '<div><label style="font-size:12px;color:#6b5d54">Desconto extra p/ Cliente (%)</label><input id="calcCli" class="sadm-input" type="number" step="1" value="0" /></div>' +
            '</div>' +
            '<div id="calcOut" class="sadm-kpi-grid" style="margin-top:16px"></div>' +
          '</div>';
        function calcUpdate() {
          var rev = Number(document.getElementById('calcRev').value || 0);
          var pct = Number(document.getElementById('calcPct').value || 0);
          var cli = Number(document.getElementById('calcCli').value || 0);
          var cost = rev * (1 - pct / 100);
          var sell = rev * (1 - cli / 100);
          var profit = sell - cost;
          document.getElementById('calcOut').innerHTML =
            '<div class="sadm-kpi"><small>Seu Custo</small><strong>' + brl(cost) + '</strong></div>' +
            '<div class="sadm-kpi"><small>Preço Final Cliente</small><strong>' + brl(sell) + '</strong></div>' +
            '<div class="sadm-kpi"><small>Lucro Líquido</small><strong style="color:#166534">' + brl(profit) + '</strong></div>';
        }
        ['calcRev', 'calcPct', 'calcCli'].forEach(function (id) {
          document.getElementById(id).addEventListener('input', calcUpdate);
        });
        calcUpdate();
      } else if (activeTab === 'relatorios') {
        var byBrand = {};
        db.products.forEach(function (p) {
          byBrand[p.brand] = (byBrand[p.brand] || 0) + 1;
        });
        content.innerHTML =
          '<div class="sadm-card"><h3>Distribuição do Catálogo por Marca</h3>' +
            Object.keys(byBrand).map(function (k) {
              return '<div style="display:flex;justify-content:space-between;padding:10px 0;border-bottom:1px solid #f0e8de"><span>' + esc(k) + '</span><strong>' + byBrand[k] + ' produtos</strong></div>';
            }).join('') +
          '</div>';
      } else if (activeTab === 'config') {
        content.innerHTML =
          '<div class="sadm-card"><h3>Alterar Senha do Painel</h3>' +
            '<form id="sadmPassChange" style="max-width:340px;display:flex;flex-direction:column;gap:10px">' +
              '<input id="cfgCur" class="sadm-input" type="password" required placeholder="Senha atual" />' +
              '<input id="cfgNew" class="sadm-input" type="password" required minlength="6" placeholder="Nova senha (mín. 6 caracteres)" />' +
              '<p id="cfgMsg" class="sadm-msg"></p>' +
              '<button type="submit" class="sadm-btn">Atualizar Senha</button>' +
            '</form>' +
          '</div>' +
          '<div class="sadm-card"><h3>Backup dos Dados</h3><button id="sadmExportBtn" class="sadm-btn sadm-btn-outline">Exportar Backup JSON</button></div>';
        document.getElementById('sadmPassChange').addEventListener('submit', function (e) {
          e.preventDefault();
          var msg = document.getElementById('cfgMsg');
          if (document.getElementById('cfgCur').value !== (localStorage.getItem(PASS_KEY) || DEFAULT_PASS)) {
            msg.style.color = '#b91c1c';
            msg.textContent = 'Senha atual incorreta.';
            return;
          }
          localStorage.setItem(PASS_KEY, document.getElementById('cfgNew').value);
          msg.style.color = '#166534';
          msg.textContent = 'Senha atualizada!';
          e.target.reset();
        });
        document.getElementById('sadmExportBtn').addEventListener('click', function () {
          var blob = new Blob([JSON.stringify(loadDB(), null, 2)], { type: 'application/json' });
          var a = document.createElement('a');
          a.href = URL.createObjectURL(blob);
          a.download = 'backup-sabrina-gestao.json';
          a.click();
        });
      }
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
