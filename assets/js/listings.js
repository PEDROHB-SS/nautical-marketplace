/* Nautica — published listings (boats for sale).
   Used to build the related listings section ("Outras embarcações") at the end of each boat page.
   If there is no other listing besides the current page, the section is hidden.

   To add a boat: copy a { … } block, paste it before the ]; and edit the values.
     pasta  = folder name inside embarcacoes/ (lowercase, hyphens, no accents)
     nome   = displayed name
     resumo = short line below the name
     preco  = displayed price
     (optional) capa / capa2 = card photos; default 01.jpg and 02.jpg from the "photos" folder
   To remove a sold or withdrawn boat: delete its block.
   The order here is the display order. */
window.NAUTICA_ANUNCIOS = [
  {
    pasta: 'focker-333-gran-turismo-chrome',
    nome: 'Focker 333 Gran Turismo CHROME',
    resumo: '2025/2026 · 2× 250 HP · 40 h de uso',
    preco: 'R$ 950.000,00',
    capa: '02.jpg',      // side profile (same card photo as the catalog and Home)
    capa2: '03.jpg'      // shown on hover
  },
  {
    pasta: 'focker-305-sport-limited',
    nome: 'Focker 305 Sport Limited',
    resumo: '2024 · MerCruiser 380 DTS Big Block · 69 h de uso',
    preco: 'R$ 680.000,00',
    capa: 'cover.jpg',
    capa2: '02.jpg'
  },
  {
    pasta: 'focker-366-gts',
    nome: 'Focker 366 GTS',
    resumo: '2023 · 2× Mercury 300 HP · 280 h de uso',
    preco: 'R$ 1.250.000,00',
    capa: 'cover.jpg',
    capa2: '02.jpg'      // shown on hover
  },
  {
    pasta: 'focker-272-gtc-black-edition',
    nome: 'Focker 272 GTC Black Edition',
    resumo: '2020 · MerCruiser 6.2 300 HP · 205 h de uso',
    preco: 'R$ 390.000,00',
    capa: 'cover.jpg',
    capa2: '01.jpg'      // shown on hover
  }
];
