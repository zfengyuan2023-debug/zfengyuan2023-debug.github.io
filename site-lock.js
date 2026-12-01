/* Shared password gate for the static site. Salt lives in /crypto.json. */
(function (global) {
  const SS_KEY = 'site-aes-k';
  const SS_SALT = 'site-aes-salt';
  const LEGACY_KEY = 'de-new-k';
  const LEGACY_SALT = 'de-new-salt';

  function b64toBytes(s) {
    const bin = atob(s);
    const u = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
    return u;
  }
  function bytesToB64(buf) {
    const u = new Uint8Array(buf);
    let s = '';
    for (let i = 0; i < u.length; i++) s += String.fromCharCode(u[i]);
    return btoa(s);
  }
  function cryptoUrl() {
    const scripts = document.getElementsByTagName('script');
    for (let i = 0; i < scripts.length; i++) {
      const src = scripts[i].getAttribute('src') || '';
      if (src.indexOf('site-lock.js') !== -1) {
        return src.replace(/site-lock\.js(?:\?.*)?$/, 'crypto.json');
      }
    }
    return '/crypto.json';
  }

  let CRYPTO = null;
  async function loadCrypto() {
    if (CRYPTO) return CRYPTO;
    if (global.SITE_CRYPTO && global.SITE_CRYPTO.salt) {
      CRYPTO = global.SITE_CRYPTO;
      return CRYPTO;
    }
    const r = await fetch(cryptoUrl(), { cache: 'no-store' });
    if (!r.ok) throw new Error('无法读取加密参数');
    CRYPTO = await r.json();
    return CRYPTO;
  }

  async function deriveKey(password, crypto) {
    const enc = new TextEncoder();
    const salt = b64toBytes(crypto.salt);
    const km = await global.crypto.subtle.importKey('raw', enc.encode(password), 'PBKDF2', false, ['deriveKey']);
    return global.crypto.subtle.deriveKey(
      { name: 'PBKDF2', salt, iterations: crypto.iter, hash: crypto.hash || 'SHA-256' },
      km, { name: 'AES-GCM', length: 256 }, true, ['decrypt']
    );
  }

  async function decryptBytes(key, envelope) {
    if (!envelope || !envelope.iv || !envelope.ct) throw new Error('数据不是密文');
    const iv = b64toBytes(envelope.iv);
    const ct = b64toBytes(envelope.ct);
    let pt = await global.crypto.subtle.decrypt({ name: 'AES-GCM', iv }, key, ct);
    if (envelope.comp === 'gzip') {
      pt = await new Response(new Blob([pt]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
    }
    return pt;
  }

  async function decryptText(key, envelope) {
    return new TextDecoder().decode(await decryptBytes(key, envelope));
  }

  async function decryptJson(key, envelope) {
    return JSON.parse(await decryptText(key, envelope));
  }

  function saveSession(key, crypto) {
    return global.crypto.subtle.exportKey('raw', key).then(function (raw) {
      try {
        sessionStorage.setItem(SS_KEY, bytesToB64(raw));
        sessionStorage.setItem(SS_SALT, crypto.salt);
      } catch (e) {}
    });
  }

  async function keyFromSession(crypto) {
    try {
      let raw = sessionStorage.getItem(SS_KEY);
      let salt = sessionStorage.getItem(SS_SALT);
      if (!raw || salt !== crypto.salt) {
        raw = sessionStorage.getItem(LEGACY_KEY);
        salt = sessionStorage.getItem(LEGACY_SALT);
        if (!raw || salt !== crypto.salt) return null;
      }
      return await global.crypto.subtle.importKey('raw', b64toBytes(raw), 'AES-GCM', true, ['decrypt']);
    } catch (e) {
      return null;
    }
  }

  function bindForm(onSubmit) {
    const form = document.getElementById('lock-form');
    const err = document.getElementById('lock-err');
    const btn = document.getElementById('lock-go');
    const input = document.getElementById('pw');
    if (!form) return;
    form.addEventListener('submit', function (ev) {
      ev.preventDefault();
      const pw = (input && input.value) || '';
      if (!pw) { if (err) err.textContent = '请输入密码'; return; }
      if (err) err.textContent = '正在验证…';
      if (btn) btn.disabled = true;
      Promise.resolve(onSubmit(pw)).catch(function () {
        if (err) err.textContent = '密码不对，或数据无法解密，请重试';
      }).finally(function () { if (btn) btn.disabled = false; });
    });
    if (input) input.focus();
  }

  async function unlockWithPassword(password, probeUrl) {
    const crypto = await loadCrypto();
    const key = await deriveKey(password, crypto);
    if (probeUrl) {
      const env = await fetch(probeUrl, { cache: 'no-store' }).then(function (r) {
        if (!r.ok) throw new Error('无法读取数据');
        return r.json();
      });
      await decryptBytes(key, env);
    }
    await saveSession(key, crypto);
    return key;
  }

  async function requireKey(probeUrl) {
    const crypto = await loadCrypto();
    let key = await keyFromSession(crypto);
    if (key && probeUrl) {
      try {
        const env = await fetch(probeUrl, { cache: 'no-store' }).then(function (r) {
          if (!r.ok) throw new Error('无法读取数据');
          return r.json();
        });
        await decryptBytes(key, env);
        return key;
      } catch (e) {
        try { sessionStorage.removeItem(SS_KEY); sessionStorage.removeItem(SS_SALT); } catch (err) {}
        key = null;
      }
    }
    if (key) return key;
    return new Promise(function (resolve, reject) {
      bindForm(function (pw) {
        return unlockWithPassword(pw, probeUrl).then(resolve, reject);
      });
    });
  }

  async function unlockPage(encUrl) {
    const key = await requireKey(encUrl);
    const env = await fetch(encUrl, { cache: 'no-store' }).then(function (r) {
      if (!r.ok) throw new Error('无法读取页面');
      return r.json();
    });
    const html = await decryptText(key, env);
    document.open();
    document.write(html);
    document.close();
  }

  global.SiteLock = {
    loadCrypto, deriveKey, decryptBytes, decryptText, decryptJson,
    unlockWithPassword, requireKey, unlockPage, keyFromSession, saveSession
  };
})(window);
