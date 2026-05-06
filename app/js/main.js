// Funções Gerais Globais

function criarCardHTML(srv) {
    const cor = categoriasCoresData[srv.categoria];
    const icone = categoriasIconesData[srv.categoria];
    
    return `
        <div class="service-card" style="--card-color: ${cor}">
            <div class="card-image" style="background-image: url('${srv.imagem}')">
                <div class="card-badge">
                    <i class="ph ${icone}"></i>
                    ${srv.categoria}
                </div>
            </div>
            <div class="card-content">
                <h3 class="card-title" style="margin-bottom: 0.25rem;">${srv.nome}</h3>
                <p class="card-location" style="margin-bottom: 0.5rem;"><i class="ph ph-map-pin"></i> ${srv.endereco} - ${srv.bairro}</p>
                ${srv.telefone ? `<p class="card-location" style="margin-bottom: 0.25rem; font-size: 0.8rem;"><i class="ph ph-phone"></i> ${srv.telefone}</p>` : ''}
                ${srv.horario && srv.horario !== 'Não informado' ? `<p class="card-location" style="margin-bottom: 1rem; font-size: 0.8rem;"><i class="ph ph-clock"></i> ${srv.horario}</p>` : ''}
                <div class="card-actions" style="margin-top: auto; display: flex; flex-direction: column; gap: 0.5rem;">
                    <a href="detalhes.html?id=${srv.id}" class="btn-primary" style="width: 100%;">Ver detalhes</a>
                    <a href="https://www.google.com/maps/search/?api=1&query=${srv.latitude},${srv.longitude}" target="_blank" class="btn-secondary" style="width: 100%; border-radius: var(--radius-full);"><i class="ph ph-map-trifold"></i> Ver no mapa</a>
                </div>
            </div>
        </div>
    `;
}

function renderizarMapaGlobal(containerId, listaServicos, interactive = true) {
    const container = document.getElementById(containerId);
    if(!container) return null;

    const centerLat = -22.7011;
    const centerLon = -46.7647;

    const map = L.map(containerId, {
        scrollWheelZoom: interactive,
        zoomControl: interactive
    }).setView([centerLat, centerLon], 14);

    L.tileLayer('https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png', {
        attribution: '&copy; OpenStreetMap &copy; CARTO',
        subdomains: 'abcd',
        maxZoom: 20
    }).addTo(map);

    if (listaServicos && listaServicos.length > 0) {
        let bounds = L.latLngBounds();

        listaServicos.forEach(s => {
            const rawColor = categoriasCoresData[s.categoria] || '#3388ff';
            
            const htmlMarker = `
                <div style="background-color: ${rawColor}; width: 30px; height: 30px; border-radius: 50% 50% 50% 0; transform: rotate(-45deg); border: 3px solid white; box-shadow: 0 2px 5px rgba(0,0,0,0.3);"></div>
            `;

            const icon = L.divIcon({
                html: htmlMarker,
                className: 'custom-leaflet-marker',
                iconSize: [30, 30],
                iconAnchor: [15, 30],
                popupAnchor: [0, -30]
            });

            const marker = L.marker([s.latitude, s.longitude], {icon}).addTo(map);
            bounds.extend([s.latitude, s.longitude]);
            
            if (interactive) {
                marker.bindPopup(`
                    <div style="font-family: 'Inter', sans-serif;">
                        <strong style="display:block; margin-bottom: 5px;">${s.nome}</strong>
                        <span style="color: #666; font-size: 13px;">${s.bairro}</span>
                        <a href="detalhes.html?id=${s.id}" style="display:block; margin-top:8px; color: #2563eb; text-decoration: none; font-weight: 500;">Ver detalhes &rarr;</a>
                    </div>
                `);
            }
        });
        
        if (listaServicos.length > 1) {
            map.fitBounds(bounds, { padding: [50, 50] });
        } else if (listaServicos.length === 1) {
            map.setView([listaServicos[0].latitude, listaServicos[0].longitude], 16);
        }
    }

    return map;
}

// Global DOM Content Loaded
document.addEventListener('DOMContentLoaded', () => {
    const btnOpen = document.querySelector('.mobile-menu-btn');
    const btnClose = document.querySelector('.close-menu-btn');
    const mobileMenu = document.querySelector('.mobile-menu');
    const overlay = document.querySelector('.mobile-menu-overlay');

    if(btnOpen && btnClose && mobileMenu && overlay) {
        const openMenu = () => {
            mobileMenu.classList.add('open');
            overlay.classList.add('visible');
        };

        const closeMenu = () => {
            mobileMenu.classList.remove('open');
            overlay.classList.remove('visible');
        };

        btnOpen.addEventListener('click', openMenu);
        btnClose.addEventListener('click', closeMenu);
        overlay.addEventListener('click', closeMenu);
    }
});

// Busca.html script
function initSearchPage() {
    let currentMapInstance = null;
    const filterInput = document.getElementById('search-input');
    const filterCategory = document.getElementById('category-select');
    const resultsContainer = document.getElementById('search-results');
    const resultsCount = document.getElementById('results-count');

    // Parse URL param for category filtering from Home
    const params = new URLSearchParams(window.location.search);
    const catParam = params.get('categoria');
    if(catParam && filterCategory.querySelector(`option[value="${catParam}"]`)) {
        filterCategory.value = catParam;
    }

    function reRender() {
        const query = filterInput.value.toLowerCase();
        const cat = filterCategory.value;

        let filtrados = servicosData.filter(s => {
            const matchQuery = s.nome.toLowerCase().includes(query) || s.bairro.toLowerCase().includes(query) || s.endereco.toLowerCase().includes(query);
            const matchCat = (cat === 'Todas') || (s.categoria === cat);
            return matchQuery && matchCat;
        });

        resultsCount.textContent = `${filtrados.length} serviço(s) encontrado(s)`;
        resultsContainer.innerHTML = '';

        if(filtrados.length === 0) {
            resultsContainer.innerHTML = `
                <div class="empty-state shadow-sm rounded-box p-4" style="grid-column: 1 / -1; width: 100%;">
                    <i class="ph ph-magnifying-glass empty-icon" style="font-size: 3rem; color: #cbd5e1;"></i>
                    <h3 style="margin-top: 10px;">Nenhum serviço encontrado</h3>
                </div>
            `;
        } else {
            filtrados.forEach(srv => {
                resultsContainer.innerHTML += criarCardHTML(srv);
            });
        }

        if(currentMapInstance) currentMapInstance.remove();
        setTimeout(() => {
            currentMapInstance = renderizarMapaGlobal('search-map', filtrados, true);
        }, 50);
    }

    filterInput.addEventListener('input', reRender);
    filterCategory.addEventListener('change', reRender);
    
    reRender();
}

// Detalhes.html script
function initDetailsPage() {
    const params = new URLSearchParams(window.location.search);
    const id = params.get('id');

    const srv = servicosData.find(s => s.id == id);
    const mainContent = document.getElementById('detalhes-main');

    if(!srv) {
        mainContent.innerHTML = `
            <div class="container mt-4 mb-4">
                <div class="empty-state shadow-sm rounded-box p-4 text-center">
                    <h3 class="text-red">Serviço não encontrado!</h3>
                    <p style="margin-bottom: 20px;">Você precisa acessar este arquivo através dos cartões da página de Busca ou Início.</p>
                    <a href="index.html" class="btn-primary mt-2">Voltar para a página inicial</a>
                </div>
            </div>
        `;
        return;
    }

    const cor = categoriasCoresData[srv.categoria];
    const icone = categoriasIconesData[srv.categoria];

    mainContent.innerHTML = `
        <div class="container mt-4 stagger-in">
            <a href="javascript:history.back()" class="btn-back" style="color: var(--color-primary); margin-bottom: 1rem;"><i class="ph ph-arrow-left"></i> Voltar</a>
            
            <div style="display: flex; align-items: center; gap: 1rem; margin-bottom: 2rem;">
                <!-- Ícone da Categoria Grande -->
                <div style="width: 80px; height: 80px; background-color: ${cor}20; color: ${cor}; border-radius: 16px; display: flex; align-items: center; justify-content: center; font-size: 2.5rem;">
                    <i class="ph ${icone}"></i>
                </div>
                
                <div>
                    <h1 style="font-size: 2rem; color: var(--color-text); margin-bottom: 0.25rem;">${srv.nome}</h1>
                    <span style="background-color: ${cor}; color: white; padding: 0.25rem 0.75rem; border-radius: var(--radius-full); font-size: 0.875rem; font-weight: 600; display: inline-block;">${srv.categoria}</span>
                </div>
            </div>
        </div>

        <div class="container mb-4 details-content-grid">
            <div class="details-main stagger-in" style="animation-delay: 100ms;">
                
                <!-- Informações de Contato / Endereço (Cartão 1) -->
                <div class="shadow-sm rounded-box p-4 bg-white border" style="margin-bottom: 1.5rem;">
                    <ul class="services-list" style="grid-template-columns: 1fr; gap: 1.5rem;">
                        <li style="align-items: flex-start;">
                            <i class="ph ph-map-pin" style="color: var(--color-primary); font-size: 1.5rem; margin-right: 0.5rem; margin-top: 2px;"></i>
                            <div>
                                <strong style="display: block; color: var(--color-text);">Endereço</strong>
                                <span style="color: var(--color-text-light);">${srv.endereco} - ${srv.bairro}</span>
                                <span style="display: block; color: var(--color-text-lighter); font-size: 0.875rem;">Amparo - SP</span>
                            </div>
                        </li>
                        
                        ${srv.telefone ? `
                        <li style="align-items: flex-start;">
                            <i class="ph ph-phone" style="color: var(--color-primary); font-size: 1.5rem; margin-right: 0.5rem; margin-top: 2px;"></i>
                            <div>
                                <strong style="display: block; color: var(--color-text);">Telefone</strong>
                                <a href="tel:${srv.telefone.replace(/\D/g,'')}" style="color: var(--color-text-light); text-decoration: none;">${srv.telefone}</a>
                            </div>
                        </li>` : ''}
                        
                        ${srv.horario && srv.horario !== 'Não informado' ? `
                        <li style="align-items: flex-start;">
                            <i class="ph ph-clock" style="color: var(--color-primary); font-size: 1.5rem; margin-right: 0.5rem; margin-top: 2px;"></i>
                            <div>
                                <strong style="display: block; color: var(--color-text);">Horário de Funcionamento</strong>
                                <span style="color: var(--color-text-light);">${srv.horario}</span>
                            </div>
                        </li>` : ''}
                        
                        ${srv.descricao ? `
                        <li style="align-items: flex-start;">
                            <i class="ph ph-info" style="color: var(--color-primary); font-size: 1.5rem; margin-right: 0.5rem; margin-top: 2px;"></i>
                            <div>
                                <strong style="display: block; color: var(--color-text);">Sobre</strong>
                                <span style="color: var(--color-text-light);">${srv.descricao}</span>
                            </div>
                        </li>` : ''}
                    </ul>
                </div>

                <!-- Serviços Oferecidos (Cartão 2) -->
                ${srv.servicos_oferecidos && srv.servicos_oferecidos.length > 0 ? `
                <div class="shadow-sm rounded-box p-4 bg-white border">
                    <h2 class="section-title-sm mb-4" style="font-size: 1.25rem;">Serviços Oferecidos</h2>
                    <ul class="services-list">
                        ${srv.servicos_oferecidos.map(s => `
                            <li style="color: var(--color-text-light);">
                                <i class="ph ph-check-circle" style="color: #10b981; font-size: 1.25rem;"></i> <span>${s}</span>
                            </li>
                        `).join('')}
                    </ul>
                </div>` : ''}

            </div>
            
            <div class="details-sidebar stagger-in" style="animation-delay: 200ms;">
                <section class="details-section shadow-sm rounded-box p-4 bg-white border">
                    <h2 class="section-title-sm">Localização no Mapa</h2>
                    <div id="details-map" class="map-container details-map mb-2 rounded-box border"></div>
                    
                    <a href="https://www.google.com/maps/search/?api=1&query=${srv.latitude},${srv.longitude}" 
                       target="_blank" 
                       class="btn-primary mt-2 flex-center" 
                       style="background-color: var(--color-primary); width: 100%;">
                        <i class="ph ph-map-trifold"></i> Abrir no Google Maps
                    </a>
                </section>
            </div>
        </div>
    `;

    setTimeout(() => {
        renderizarMapaGlobal('details-map', [srv], false);
    }, 50);
}
