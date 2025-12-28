document.addEventListener('DOMContentLoaded', () => {
    loadNews(); 
});

async function loadNews(params = '') {
    const container = document.getElementById('newsContainer');
    container.innerHTML = `
        <div class="card" style="grid-column: 1/-1; text-align:center; border:none; box-shadow:none; background:transparent;">
            <h3 style="color:var(--text-main);">🔄 Memuat Data...</h3>
        </div>`;

    try {
        const response = await fetch(`/api/news?${params}`);
        const newsData = await response.json();

        container.innerHTML = '';

        if (newsData.length === 0) {
            container.innerHTML = `
                <div class="empty" style="grid-column: 1/-1;">
                    ❌ Tidak ada berita ditemukan untuk kategori ini.
                </div>`;
            return;
        }

        newsData.forEach(news => {
            const card = document.createElement('article');
            card.className = 'card';
            
            const date = new Date(news.published_at).toLocaleDateString('id-ID', {
                day: 'numeric', month: 'short', year: 'numeric'
            });

            const imgUrl = news.image_url || 'https://via.placeholder.com/400x200?text=Game+Journey';

            card.innerHTML = `
                <img src="${imgUrl}" alt="${news.title}" class="card__img" onerror="this.src='https://via.placeholder.com/400x200?text=Error'">
                <div class="card__body">
                    <span class="badge">${news.source_name || 'News'}</span>
                    <h3 class="card__title">${news.title}</h3>
                    <p class="card__excerpt" style="font-size:14px; margin-top:5px;">${date}</p>
                    <div class="card__meta" style="margin-top:auto;">
                        <a href="${news.url}" target="_blank" style="color:var(--accent-blue); font-size:12px;">BACA SELENGKAPNYA &rarr;</a>
                    </div>
                </div>
            `;
            container.appendChild(card);
        });

    } catch (error) {
        console.error('Error:', error);
        container.innerHTML = '<div class="empty">Gagal memuat berita :( Cek Server!</div>';
    }
}

function filterCategory(category, element) {
    document.querySelectorAll('.nav__link').forEach(link => link.classList.remove('active'));
    
    element.classList.add('active');

    if (category === 'all') {
        loadNews();
    } else {
        loadNews(`category=${category}`);
    }
}

function searchNews() {
    const input = document.querySelector('.field input').value;
    const category = document.querySelector('.field select').value; 
    
    if (input.trim() !== "") {
        loadNews(`search=${input}`);
    } else {
        loadNews(); 
    }
}