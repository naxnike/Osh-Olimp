
const API = '/api';
const notifEl = document.getElementById('notif');

function notify(text, t = 3000) { notifEl.textContent = text; notifEl.classList.remove('hidden'); setTimeout(() => notifEl.classList.add('hidden'), t); }
function openModal(id) { document.getElementById(id).style.display = 'flex'; }
function closeModal(id) { document.getElementById(id).style.display = 'none'; }
document.addEventListener('click', (e) => { if (e.target.dataset.close !== undefined) e.target.closest('.modal').style.display = 'none'; });


document.getElementById('aboutBtn').addEventListener('click', () => openModal('aboutModal'));
document.getElementById('regBtn').addEventListener('click', () => openModal('regModal'));
document.getElementById('loginBtn').addEventListener('click', () => openModal('loginModal'));
document.getElementById('applyBtn').addEventListener('click', () => openModal('applyModal'));
document.getElementById('adminPanelBtn').addEventListener('click', openAdminPanelModal);
document.getElementById('ownerPanelBtn').addEventListener('click', () => openModal('ownerModal'));


function saveToken(tok) { localStorage.setItem('olimp_token', tok); }
function getToken() { return localStorage.getItem('olimp_token'); }
function clearToken() { localStorage.removeItem('olimp_token'); }

function authHeaders() { const t = getToken(); return t ? { 'Authorization': 'Bearer ' + t } : {}; }


function updateAuthUI() {
    const t = getToken();
    if (t) { document.getElementById('regBtn').style.display = 'none'; document.getElementById('loginBtn').style.display = 'none'; document.getElementById('logoutBtn').style.display = 'inline-block'; }
    else { document.getElementById('regBtn').style.display = 'inline-block'; document.getElementById('loginBtn').style.display = 'inline-block'; document.getElementById('logoutBtn').style.display = 'none'; }
}
document.getElementById('logoutBtn').addEventListener('click', () => { clearToken(); updateAuthUI(); notify('Вы вышли'); });


document.getElementById('regSubmit').addEventListener('click', async () => {
    const fio = document.getElementById('regFio').value.trim();
    const email = document.getElementById('regEmail').value.trim().toLowerCase();
    const pass = document.getElementById('regPass').value;
    if (!fio || !email || !pass) { notify('Заполните все поля'); return; }
    try {
        const res = await fetch(API + '/register', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ fio, email, password: pass }) });
        const d = await res.json();
        if (d.token) { saveToken(d.token); updateAuthUI(); closeModal('regModal'); notify('Регистрация успешна'); loadPosts(); }
        else notify(d.error || 'Ошибка');
    } catch (e) { console.error(e); notify('Ошибка сети'); }
});


document.getElementById('loginSubmit').addEventListener('click', async () => {
    const email = document.getElementById('loginEmail').value.trim().toLowerCase();
    const pass = document.getElementById('loginPass').value;
    if (!email || !pass) { notify('Введите email и пароль'); return; }
    try {
        const res = await fetch(API + '/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email, password: pass }) });
        const d = await res.json();
        if (d.token) { saveToken(d.token); updateAuthUI(); closeModal('loginModal'); notify('Вход успешен'); loadPosts(); }
        else notify(d.error || 'Ошибка входа');
    } catch (e) { console.error(e); notify('Ошибка сети'); }
});


document.getElementById('applySubmit').addEventListener('click', async () => {
    const token = getToken(); if (!token) { notify('Сначала войдите'); openModal('loginModal'); return; }
    try {
        const res = await fetch(API + '/request', { method: 'POST', headers: { ...authHeaders(), 'Content-Type': 'application/json' } });
        const d = await res.json();
        if (d.success) { notify('Заявка отправлена'); closeModal('applyModal'); }
        else notify(d.error || 'Ошибка');
    } catch (e) { console.error(e); notify('Ошибка сети'); }
});


function openAdminPanelModal() {
    const t = getToken();
    if (!t) { notify('Сначала войдите как админ'); openModal('loginModal'); return; }
  
    fetch(API + `/isAdmin?email=${encodeURIComponent(getEmailFromToken())}`)
        .then(r => r.json()).then(d => {
            if (d.isAdmin) openModal('adminPanelModal');
            else { notify('Вы не админ (владелец не принял заявку)'); clearToken(); updateAuthUI(); }
        }).catch(e => { console.error(e); notify('Ошибка сети'); });
}


document.getElementById('postSubmit').addEventListener('click', async () => {
    const t = getToken(); if (!t) { notify('Сначала войдите'); openModal('loginModal'); return; }
    const title = document.getElementById('postTitle').value.trim();
    const desc = document.getElementById('postDesc').value.trim();
    const img = document.getElementById('postImage').files[0];
    if (!img || !desc) { notify('Добавьте фото и описание'); return; }
    const form = new FormData(); form.append('image', img); form.append('description', desc); form.append('title', title);
    try {
        const res = await fetch(API + '/post', { method: 'POST', body: form, headers: authHeaders() });
        const d = await res.json();
        if (d.success) { notify('Пост опубликован'); closeModal('adminPanelModal'); loadPosts(); }
        else notify(d.error || 'Ошибка публикации');
    } catch (e) { console.error(e); notify('Ошибка сети'); }
});


async function loadPosts() {
    try {
        const res = await fetch(API + '/posts');
        const posts = await res.json();
        const container = document.getElementById('posts');
        container.innerHTML = '';
        posts.forEach(p => {
            const card = document.createElement('article'); card.className = 'post-card';
            const img = document.createElement('img'); img.src = p.imagePath; img.alt = 'img';
            img.style.cursor = 'pointer';
            img.addEventListener('click', () => viewPost(p.id));
            const body = document.createElement('div'); body.className = 'post-body';
            const title = document.createElement('h3'); title.className = 'post-title'; title.textContent = p.title || 'Новости';
            const desc = document.createElement('p'); desc.className = 'post-desc'; desc.textContent = p.description;
            const meta = document.createElement('p'); meta.style.fontSize = '0.8rem'; meta.style.color = '#94a3b8'; meta.textContent = new Date(p.createdAt).toLocaleString();
            const actions = document.createElement('div'); actions.className = 'post-actions';

            const openBtn = document.createElement('button'); openBtn.className = 'btn'; openBtn.textContent = 'Открыть'; openBtn.onclick = () => viewPost(p.id);
            actions.appendChild(openBtn);

            const likeBtn = document.createElement('button'); likeBtn.className = 'btn'; likeBtn.textContent = '❤';
            likeBtn.onclick = () => likePost(p.id);
            actions.appendChild(likeBtn);

         
            const token = getToken();
            if (token) {
                try {
                    const payload = JSON.parse(atob(token.split('.')[1]));
                    if (payload.isAdmin || payload.email === p.authorEmail) {
                        const del = document.createElement('button'); del.className = 'btn ghost'; del.textContent = 'Удалить'; del.onclick = () => deletePost(p.id);
                        actions.appendChild(del);
                    }
                } catch (_) { }
            }
         
            const ownerDel = document.createElement('button'); ownerDel.className = 'btn ghost'; ownerDel.textContent = 'Удалить (владелец)';
            ownerDel.onclick = () => ownerDeletePostPrompt(p.id);
            actions.appendChild(ownerDel);

            body.appendChild(title); body.appendChild(desc); body.appendChild(meta); body.appendChild(actions);
            card.appendChild(img); card.appendChild(body);
            container.appendChild(card);
        });
    } catch (e) { console.error(e); notify('Ошибка загрузки постов'); }
}


async function viewPost(id) {
    try {
        const res = await fetch(API + `/post/${id}`);
        const d = await res.json();
        if (d.error) return notify(d.error);
        const p = d.post;
        document.getElementById('pvTitle').textContent = p.title || 'Пост';
        document.getElementById('pvImage').src = p.imagePath;
        document.getElementById('pvDesc').textContent = p.description;
        const cWrap = document.getElementById('pvComments'); cWrap.innerHTML = '';
        d.comments.forEach(c => {
            const div = document.createElement('div'); div.style.padding = '8px'; div.style.borderBottom = '1px solid rgba(0,0,0,0.06)';
            div.innerHTML = `<strong>${escapeHtml(c.userEmail || 'Аноним')}</strong><div style="margin-top:6px">${escapeHtml(c.content)}</div>`;
 
            const t = getToken();
            if (t) {
                try {
                    const payload = JSON.parse(atob(t.split('.')[1]));
                    if (payload.isAdmin) {
                        const btn = document.createElement('button'); btn.className = 'btn ghost'; btn.textContent = 'Удалить'; btn.style.marginLeft = '8px';
                        btn.onclick = () => deleteComment(c.id, id);
                        div.appendChild(btn);
                    }
                } catch (_) { }
            }
            cWrap.appendChild(div);
        });
        document.getElementById('pvCommentBtn').onclick = () => postComment(id);
        openModal('postViewModal');
    } catch (e) { console.error(e); notify('Ошибка загрузки поста'); }
}


async function postComment(postId) {
    const input = document.getElementById('pvCommentInput');
    const text = input.value.trim(); if (!text) { notify('Напишите комментарий'); return; }
    const token = getToken(); if (!token) { notify('Сначала войдите'); openModal('loginModal'); return; }
    try {
        const res = await fetch(API + `/post/${postId}/comment`, { method: 'POST', headers: { ...authHeaders(), 'Content-Type': 'application/json' }, body: JSON.stringify({ content: text }) });
        const d = await res.json();
        if (d.success) { notify('Комментарий добавлен'); input.value = ''; viewPost(postId); }
        else notify(d.error || 'Ошибка');
    } catch (e) { console.error(e); notify('Ошибка сети'); }
}


async function deleteComment(id, postId) {
    if (!confirm('Удалить комментарий?')) return;
    const token = getToken(); if (!token) { notify('Сначала войдите'); return; }
    try {
        const res = await fetch(API + `/comment/${id}`, { method: 'DELETE', headers: { ...authHeaders(), 'Content-Type': 'application/json' } });
        const d = await res.json();
        if (d.success) { notify('Комментарий удалён'); viewPost(postId); } else notify(d.error || 'Ошибка');
    } catch (e) { console.error(e); notify('Ошибка сети'); }
}
async function likePost(id) {
    const token = getToken(); if (!token) { notify('Сначала войдите'); openModal('loginModal'); return; }
    try {
        const res = await fetch(API + `/post/${id}/like`, { method: 'POST', headers: { ...authHeaders(), 'Content-Type': 'application/json' } });
        const d = await res.json();
        if (d.success) notify('Лайк зафиксирован');
        else notify(d.error || 'Ошибка');
    } catch (e) { console.error(e); notify('Ошибка сети'); }
}


async function deletePost(id) {
    if (!confirm('Удалить пост?')) return;
    const token = getToken(); if (!token) { notify('Сначала войдите'); return; }
    try {
        const res = await fetch(API + `/post/${id}`, { method: 'DELETE', headers: { ...authHeaders(), 'Content-Type': 'application/json' } });
        const d = await res.json();
        if (d.success) { notify('Пост удалён'); loadPosts(); } else notify(d.error || 'Ошибка');
    } catch (e) { console.error(e); notify('Ошибка сети'); }
}

async function ownerDeletePostPrompt(id) {
    const pass = prompt('Введите пароль владельца:');
    if (!pass) return;
    try {
        const res = await fetch(API + `/post/${id}`, { method: 'DELETE', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ownerPassword: pass }) });
        const d = await res.json();
        if (d.success) { notify('Пост удалён (владелец)'); loadPosts(); } else notify(d.error || 'Ошибка');
    } catch (e) { console.error(e); notify('Ошибка сети'); }
}


let ownerAttempts = 3; let ownerLocked = false;
document.getElementById('ownerAuthBtn').addEventListener('click', () => {
    if (ownerLocked) { notify('Заблокировано. Подождите.'); return; }
    const pass = document.getElementById('ownerPass').value;
    if (pass === 'anvar199999') { document.getElementById('ownerData').style.display = 'block'; document.getElementById('ownerMsg').textContent = ''; loadOwnerRequests(); loadOwnerAdmins(); loadOwnerPosts(); }
    else { ownerAttempts--; document.getElementById('ownerMsg').textContent = `Неверный пароль. Осталось ${ownerAttempts}`; if (ownerAttempts <= 0) { ownerLocked = true; document.getElementById('ownerMsg').textContent = 'Заблокировано на 5 минут'; setTimeout(() => { ownerLocked = false; ownerAttempts = 3; document.getElementById('ownerMsg').textContent = ''; }, 5 * 60 * 1000); } }
});

document.querySelectorAll('.owner-tabs .tab').forEach(btn => {
    btn.addEventListener('click', () => {
        document.querySelectorAll('.owner-tabs .tab').forEach(t => t.classList.remove('active'));
        btn.classList.add('active');
        const tab = btn.dataset.tab;
        document.getElementById('ownerRequests').style.display = tab === 'requests' ? 'block' : 'none';
        document.getElementById('ownerAdmins').style.display = tab === 'admins' ? 'block' : 'none';
        document.getElementById('ownerPosts').style.display = tab === 'posts' ? 'block' : 'none';
    });
});

async function loadOwnerRequests() {
    try {
        const res = await fetch(API + '/requests');
        const data = await res.json();
        const cont = document.getElementById('ownerRequests'); cont.innerHTML = '';
        if (!data.length) { cont.innerHTML = '<p>Заявок нет</p>'; return; }
        data.forEach(r => {
            const el = document.createElement('div'); el.style.padding = '10px'; el.style.borderBottom = '1px solid rgba(0,0,0,0.06)';
            el.innerHTML = `<strong>${r.fio}</strong> — ${r.email} <div style="margin-top:8px;color:${r.status === 'pending' ? '#2563eb' : '#6b7280'}">Статус: ${r.status}</div>`;
            if (r.status === 'pending') {
                const a = document.createElement('button'); a.className = 'btn'; a.textContent = 'Принять'; a.style.marginLeft = '10px';
                a.onclick = () => ownerApprove(r.id);
                const b = document.createElement('button'); b.className = 'btn ghost'; b.textContent = 'Отклонить'; b.onclick = () => ownerReject(r.id);
                el.appendChild(a); el.appendChild(b);
            }
            cont.appendChild(el);
        });
    } catch (e) { console.error(e); notify('Ошибка загрузки заявок'); }
}

async function loadOwnerAdmins() {
    try {
        const res = await fetch(API + '/admins');
        const data = await res.json();
        const cont = document.getElementById('ownerAdmins'); cont.innerHTML = '';
        if (!data.length) { cont.innerHTML = '<p>Админов нет</p>'; return; }
        data.forEach(a => {
            const el = document.createElement('div'); el.style.padding = '10px'; el.style.borderBottom = '1px solid rgba(0,0,0,0.06)';
            el.innerHTML = `<strong>${a.fio}</strong> — ${a.email} <div style="margin-top:6px;color:#94a3b8">${new Date(a.createdAt).toLocaleString()}</div>`;
            const del = document.createElement('button'); del.className = 'btn ghost'; del.textContent = 'Удалить'; del.style.marginLeft = '10px';
            del.onclick = () => ownerDeleteAdmin(a.id);
            el.appendChild(del); cont.appendChild(el);
        });
    } catch (e) { console.error(e); notify('Ошибка загрузки админов'); }
}

async function loadOwnerPosts() {
    try {
        const res = await fetch(API + '/posts');
        const data = await res.json();
        const cont = document.getElementById('ownerPosts'); cont.innerHTML = '';
        if (!data.length) { cont.innerHTML = '<p>Постов нет</p>'; return; }
        data.forEach(p => {
            const el = document.createElement('div'); el.style.padding = '10px'; el.style.borderBottom = '1px solid rgba(0,0,0,0.06)';
            el.innerHTML = `<strong>${p.title || 'Без заголовка'}</strong> — ${p.authorEmail || p.authorEmail} <div style="margin-top:6px;color:#94a3b8">${new Date(p.createdAt).toLocaleString()}</div>`;
            const del = document.createElement('button'); del.className = 'btn ghost'; del.textContent = 'Удалить'; del.style.marginLeft = '10px';
            del.onclick = () => ownerDeletePostPrompt(p.id);
            el.appendChild(del); cont.appendChild(el);
        });
    } catch (e) { console.error(e); notify('Ошибка загрузки постов'); }
}

async function ownerApprove(id) {
    const pass = prompt('Пароль владельца:'); if (!pass) return;
    try {
        const res = await fetch(API + '/approve', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ requestId: id, ownerPassword: pass }) });
        const d = await res.json(); if (d.success) { notify('Заявка принята'); loadOwnerRequests(); loadOwnerAdmins(); } else notify(d.error || 'Ошибка');
    } catch (e) { console.error(e); notify('Ошибка сети'); }
}

async function ownerReject(id) {
    const pass = prompt('Пароль владельца:'); if (!pass) return;
    try {
        const res = await fetch(API + '/reject', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ requestId: id, ownerPassword: pass }) });
        const d = await res.json(); if (d.success) { notify('Отклонено'); loadOwnerRequests(); } else notify(d.error || 'Ошибка');
    } catch (e) { console.error(e); notify('Ошибка сети'); }
}

async function ownerDeleteAdmin(id) {
    const pass = prompt('Пароль владельца:'); if (!pass) return;
    try {
        const res = await fetch(API + '/deleteAdmin', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ adminId: id, ownerPassword: pass }) });
        const d = await res.json(); if (d.success) { notify('Админ удалён'); loadOwnerAdmins(); } else notify(d.error || 'Ошибка');
    } catch (e) { console.error(e); notify('Ошибка сети'); }
}


function escapeHtml(s) { if (!s) return ''; return s.replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }
function getEmailFromToken() { try { const t = getToken(); if (!t) return null; return JSON.parse(atob(t.split('.')[1])).email; } catch (e) { return null; } }


updateAuthUI();
loadPosts();


(function snow() {
    const c = document.createElement('canvas');
    c.id = 'snowCanvas';
    document.body.appendChild(c);
    const ctx = c.getContext('2d');
    let w = c.width = innerWidth, h = c.height = innerHeight;
    window.addEventListener('resize', () => { w = c.width = innerWidth; h = c.height = innerHeight; });
    const flakes = Array.from({ length: 40 }).map(() => ({ x: Math.random() * w, y: Math.random() * h, r: Math.random() * 3 + 1, d: Math.random() * 2 }));
    let angle = 0;
    function draw() {
        ctx.clearRect(0, 0, w, h);
        ctx.fillStyle = 'rgba(255,255,255,0.9)';
        flakes.forEach(f => {
            ctx.beginPath();
            ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
            ctx.fill();
        });
        move();
        requestAnimationFrame(draw);
    }
    function move() { angle += 0.01; flakes.forEach(f => { f.y += Math.pow(f.d, 2) + 0.6; f.x += Math.sin(angle) * 1.5; if (f.y > h) { f.y = -10; f.x = Math.random() * w; } }); }
    draw();
})();
