#!/usr/bin/env node
/**
 * Google Fonts Downloader & Base64 Converter
 * Descarga fuentes de Google Fonts y las convierte a base64 para self-hosting
 */

const https = require('https');
const fs = require('fs');
const path = require('path');

const FONTS_DIR = path.join(__dirname, 'assets');

// Fonts to download from Google: Barlow Condensed + DM Sans
const FONT_URLS = {
  'Barlow Condensed': {
    400: 'https://fonts.gstatic.com/s/barlowcondensed/v13/HTxpL2g9NfZOaVysAqSp3qRFek7dA9mKqH-G_xTBr--x_Cw.woff2',
    600: 'https://fonts.gstatic.com/s/barlowcondensed/v13/HTxpL2g9NfZOaVysAqSp3qRFek7dA9mKqH6G__TBr--x_Cw.woff2',
    700: 'https://fonts.gstatic.com/s/barlowcondensed/v13/HTxpL2g9NfZOaVysAqSp3qRFek7dA9mKqH8G_xTBr--x_Cw.woff2',
    900: 'https://fonts.gstatic.com/s/barlowcondensed/v13/HTxpL2g9NfZOaVysAqSp3qRFek7dA9mKqH0H_xTBr--x_Cw.woff2'
  },
  'DM Sans': {
    300: 'https://fonts.gstatic.com/s/dmsans/v11/cY86N_y8Eq-SZ3R_VT0R2Wlsde9eWAiqWxD5sxHfbvE.woff2',
    400: 'https://fonts.gstatic.com/s/dmsans/v11/cY86N_y8Eq-SZ3R_VT0R2Wlsde9eWAiqVPD5sxHfbvE.woff2',
    500: 'https://fonts.gstatic.com/s/dmsans/v11/cY86N_y8Eq-SZ3R_VT0R2Wlsde9eWAiqWPz5sxHfbvE.woff2',
    '400i': 'https://fonts.gstatic.com/s/dmsans/v11/cY87N_y8Eq-SZ3R_VT0R2Wlsde9eWDU2AcbKhzHfbvEjvxnV9pEjWA.woff2'
  }
};

async function downloadFont(url, filename) {
  return new Promise((resolve, reject) => {
    https.get(url, (res) => {
      if (res.statusCode !== 200) {
        reject(new Error(`Failed to download ${filename}: ${res.statusCode}`));
        return;
      }

      const buffer = [];
      res.on('data', (chunk) => buffer.push(chunk));
      res.on('end', () => {
        const fontBuffer = Buffer.concat(buffer);
        const base64 = fontBuffer.toString('base64');
        resolve(base64);
      });
    }).on('error', reject);
  });
}

async function generateCSSFile() {
  console.log('🔤 Descargando fuentes de Google Fonts...');
  
  let cssContent = `/* FitTracker Optimized Fonts - Self-hosted
   Generated: ${new Date().toISOString()}
   Strategy: Barlow Condensed + DM Sans embedded with system font fallback
*/

`;

  // Download Barlow Condensed
  cssContent += `/* ──────────────────────────────────────────────────────────
   BARLOW CONDENSED (Display font)
   Weights: 400, 600, 700, 900
   ────────────────────────────────────────────────────────── */\n\n`;

  for (const [weight, url] of Object.entries(FONT_URLS['Barlow Condensed'])) {
    try {
      const base64 = await downloadFont(url, `Barlow Condensed ${weight}`);
      cssContent += `@font-face {
  font-family: 'Barlow Condensed';
  font-style: normal;
  font-weight: ${weight};
  font-display: swap;
  src: url('data:font/woff2;base64,${base64}') format('woff2');
}\n\n`;
      console.log(`✓ Barlow Condensed ${weight}`);
    } catch (err) {
      console.error(`✗ Error downloading Barlow Condensed ${weight}:`, err.message);
    }
  }

  // Download DM Sans
  cssContent += `/* ──────────────────────────────────────────────────────────
   DM SANS (Body font)
   Weights: 300, 400, 500 | Italic: 400
   ────────────────────────────────────────────────────────── */\n\n`;

  for (const [weight, url] of Object.entries(FONT_URLS['DM Sans'])) {
    const isItalic = weight.includes('i');
    const fontWeight = weight.replace('i', '');
    
    try {
      const base64 = await downloadFont(url, `DM Sans ${weight}`);
      cssContent += `@font-face {
  font-family: 'DM Sans';
  font-style: ${isItalic ? 'italic' : 'normal'};
  font-weight: ${fontWeight};
  font-display: swap;
  src: url('data:font/woff2;base64,${base64}') format('woff2');
}\n\n`;
      console.log(`✓ DM Sans ${weight}`);
    } catch (err) {
      console.error(`✗ Error downloading DM Sans ${weight}:`, err.message);
    }
  }

  // Add fallback system fonts
  cssContent += `/* System font fallbacks for guaranteed rendering */`;

  // Write to file
  const outputPath = path.join(FONTS_DIR, 'fonts.css');
  fs.writeFileSync(outputPath, cssContent, 'utf8');
  console.log(`\n✅ Fonts CSS generated: ${outputPath}`);
  console.log(`📊 File size: ${(Buffer.byteLength(cssContent) / 1024).toFixed(2)} KB`);
}

// Run
generateCSSFile().catch(err => {
  console.error('Fatal error:', err);
  process.exit(1);
});
