(function(){
  const html = document.documentElement;
  const btn = document.getElementById('themeToggle');
  const year = document.getElementById('year');
  if (year) year.textContent = new Date().getFullYear();

  function getPreferredTheme(){
    const stored = localStorage.getItem('theme');
    if (stored === 'light' || stored === 'dark') return stored;
    return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  }
  function applyTheme(theme){ html.setAttribute('data-theme', theme); }
  function toggleTheme(){ const next = html.getAttribute('data-theme') === 'dark' ? 'light' : 'dark'; localStorage.setItem('theme', next); applyTheme(next); }

  applyTheme(getPreferredTheme());
  if (btn) btn.addEventListener('click', toggleTheme);

  async function fetchSvgText(url){
    const res = await fetch(url, { cache: 'no-store' });
    if (!res.ok) throw new Error('Failed to load SVG: ' + url);
    return await res.text();
  }

  function svgToDataUrl(svgText, size){
    // Ensure the root SVG has explicit width/height matching desired size
    const withSize = svgText
      .replace(/width=\"(.*?)\"/i, '')
      .replace(/height=\"(.*?)\"/i, '')
      .replace('<svg ', `<svg width="${size}" height="${size}" `);
    const blob = new Blob([withSize], { type: 'image/svg+xml' });
    return URL.createObjectURL(blob);
  }

  async function exportPngFromSvgUrl(svgUrl, outName, size){
    const svgText = await fetchSvgText(svgUrl);
    const dataUrl = svgToDataUrl(svgText, size);
    const img = new Image();
    img.decoding = 'async';
    // Important for color accuracy on dark backgrounds
    img.style.background = 'transparent';

    await new Promise((resolve, reject)=>{
      img.onload = () => resolve();
      img.onerror = reject;
      img.src = dataUrl;
    });

    const canvas = document.createElement('canvas');
    canvas.width = size; canvas.height = size;
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0,0,size,size);
    ctx.drawImage(img, 0, 0, size, size);

    canvas.toBlob((blob)=>{
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = `${outName}-${size}.png`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(dataUrl);
    }, 'image/png');
  }

  document.querySelectorAll('[data-export]').forEach((btn)=>{
    btn.addEventListener('click', async (e)=>{
      const card = e.currentTarget.closest('.card');
      const sizeSel = card.querySelector('[data-size]');
      const size = parseInt(sizeSel.value, 10) || 1024;
      const src = e.currentTarget.getAttribute('data-src');
      const name = e.currentTarget.getAttribute('data-name');
      try {
        await exportPngFromSvgUrl(src, name, size);
      } catch (err) {
        console.error(err);
        alert('PNG export failed.');
      }
    });
  });
})();
