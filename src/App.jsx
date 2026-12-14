import {
  getRedirectResult,
  onAuthStateChanged,
  signInWithPopup,
  signInWithRedirect,
  signOut,
} from 'firebase/auth';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { AggregationView } from './components/AggregationView';
import { DashboardView } from './components/DashboardView';
import { Gate } from './components/Gate';
import { HistoryView } from './components/HistoryView';
import {
  ConfirmModal,
  HistoryDeleteModal,
  HistoryViewModal,
  ImportModal,
  InstallGuideModal,
  PassModal,
  PassPromptModal,
  RenameModal,
  SectionModal,
  ValuesModal,
} from './components/Modals';
import { SectionView } from './components/SectionView';
import { SettingsView } from './components/SettingsView';
import { Sidebar } from './components/Sidebar';
import { ToastContainer } from './components/Toast';
import { Topbar } from './components/Topbar';
import {
  auth,
  configureAuthPersistence,
  googleProvider,
  isFirebaseConfigured,
} from './config/firebase';
import {
  deleteUserRecord,
  getDatabaseErrorMessage,
  getUserRecord,
  saveUserPortfolio,
  saveUserProfile,
  saveUserRecord,
  subscribeToUserPortfolio,
} from './services/database';
import { AVATAR_COLORS, CRYPTO_OK, DEFAULT_UI, K } from './utils/constants';
import { b64d, decryptJSON, deriveKey, encryptJSON } from './utils/crypto';
import { fmtMonth, todayISO, uid } from './utils/format';
import { FX } from './utils/fx';
import {
  clone,
  holdingsOf,
  migrate,
  newData,
  newSection,
  recordSnapshot,
  seedHistory,
} from './utils/portfolio';
import { getUI, LS, saveUI, setStorageErrorHandler } from './utils/storage';
import { applyPwaUpdate, promptInstall, syncThemeColor, usePwa } from './utils/pwa';

function applyThemeAttr(theme) {
  if (theme === 'light' || theme === 'dark') {
    document.documentElement.setAttribute('data-theme', theme);
  } else {
    document.documentElement.removeAttribute('data-theme');
  }
}

export default function App() {
  const [ui, setUi] = useState(() => Object.assign({}, DEFAULT_UI, getUI()));
  const [sysDark, setSysDark] = useState(() =>
    typeof window !== 'undefined' && window.matchMedia
      ? window.matchMedia('(prefers-color-scheme: dark)').matches
      : false
  );

  const [user, setUser] = useState(null);
  const [profileMeta, setProfileMeta] = useState(null);
  const [data, setData] = useState(null);
  const [view, setView] = useState('dashboard');
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const [gateMode, setGateMode] = useState(isFirebaseConfigured ? 'loading' : 'auth');
  const [authError, setAuthError] = useState('');
  const [loadingMessage, setLoadingMessage] = useState('Checking your session…');

  const [todayFx, setTodayFx] = useState(null);
  const [todayFxSrc, setTodayFxSrc] = useState(null);
  const [modal, setModal] = useState(null);
  const [toasts, setToasts] = useState([]);

  const keyRef = useRef(null);
  const saltRef = useRef(null);
  const encryptedEnvelopeRef = useRef(null);
  const saveChainRef = useRef(Promise.resolve());
  const lastSyncedJsonRef = useRef('');
  const userRef = useRef(null);
  const skipRestoreScrollRef = useRef(false);
  userRef.current = user;

  const toast = useCallback((msg, type = 'ok', ms = 3200) => {
    const id = uid();
    setToasts(prev => [...prev, { id, msg, type, fading: false }]);
    setTimeout(() => {
      setToasts(prev => prev.map(t => (t.id === id ? { ...t, fading: true } : t)));
      setTimeout(() => {
        setToasts(prev => prev.filter(t => t.id !== id));
      }, 300);
    }, ms);
  }, []);

  useEffect(() => {
    setStorageErrorHandler(toast);
    return () => setStorageErrorHandler(null);
  }, [toast]);

  useEffect(() => {
    applyThemeAttr(ui.theme);
  }, [ui.theme]);

  useEffect(() => {
    const mq = window.matchMedia?.('(prefers-color-scheme: dark)');
    if (!mq) return;
    const onChange = e => setSysDark(e.matches);
    mq.addEventListener?.('change', onChange);
    return () => mq.removeEventListener?.('change', onChange);
  }, []);

  // Lock background page scroll while mobile sidebar drawer is open
  useEffect(() => {
    if (!sidebarOpen || !data) return;
    const mq = window.matchMedia?.('(max-width: 960px)');
    const onMqChange = e => {
      if (!e.matches) setSidebarOpen(false);
    };
    mq?.addEventListener?.('change', onMqChange);

    const onKeyDown = e => {
      if (e.key === 'Escape') setSidebarOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);

    const scrollY = window.scrollY || window.pageYOffset || 0;
    document.documentElement.classList.add('scroll-locked');
    document.body.style.top = `-${scrollY}px`;

    return () => {
      mq?.removeEventListener?.('change', onMqChange);
      window.removeEventListener('keydown', onKeyDown);
      document.documentElement.classList.remove('scroll-locked');
      document.body.style.top = '';
      if (skipRestoreScrollRef.current) {
        skipRestoreScrollRef.current = false;
        window.scrollTo({ top: 0 });
      } else {
        window.scrollTo(0, scrollY);
      }
    };
  }, [sidebarOpen]);

  const isDark = ui.theme === 'dark' || (ui.theme === 'system' && sysDark);
  const pwa = usePwa();
  const updateNotifiedRef = useRef(false);

  useEffect(() => {
    syncThemeColor(isDark);
  }, [isDark]);

  useEffect(() => {
    if (pwa.updateAvailable && !updateNotifiedRef.current) {
      updateNotifiedRef.current = true;
      toast('App update ready — open Settings to reload', 'ok', 5000);
    }
  }, [pwa.updateAvailable, toast]);

  const updateUI = useCallback(patch => {
    setUi(prev => {
      const next = Object.assign({}, prev, patch);
      saveUI(next);
      return next;
    });
  }, []);

  const toggleTheme = useCallback(() => {
    updateUI({ theme: isDark ? 'light' : 'dark' });
  }, [isDark, updateUI]);

  const loadTodayFx = useCallback(async (force = false) => {
    const r = await FX.get(todayISO(), { force });
    if (r) {
      setTodayFx(r.rate);
      setTodayFxSrc(r.src);
      return r;
    } else {
      setTodayFx(FX.latest());
      setTodayFxSrc(null);
      return null;
    }
  }, []);

  const persistData = useCallback(
    (targetUid, snapshot, key = keyRef.current, salt = saltRef.current) => {
      const copy = clone(snapshot);
      lastSyncedJsonRef.current = JSON.stringify(copy);
      saveChainRef.current = saveChainRef.current
        .then(async () => {
          const payload = key ? await encryptJSON(copy, key, salt) : copy;
          if (key) encryptedEnvelopeRef.current = payload;
          else encryptedEnvelopeRef.current = null;
          LS.set(K.data(targetUid), payload);
          await saveUserPortfolio(targetUid, payload);
        })
        .catch(e => {
          toast(getDatabaseErrorMessage(e, 'save your portfolio'), 'error', 4500);
        });
      return saveChainRef.current;
    },
    [toast]
  );

  const startApp = useCallback(
    (targetUid, loadedData, metaObj, key, salt) => {
      keyRef.current = key;
      saltRef.current = salt;
      updateUI({ lastProfile: targetUid });

      let nextData = loadedData;
      const seeded = seedHistory(nextData);
      if (seeded.changed) {
        nextData = seeded.data;
        persistData(targetUid, nextData, key, salt);
      } else {
        lastSyncedJsonRef.current = JSON.stringify(nextData);
      }

      setProfileMeta(metaObj);
      setData(nextData);
      setGateMode(null);
      setAuthError('');
      setView(v =>
        v.startsWith('section:') || ['dashboard', 'aggregation', 'history', 'settings'].includes(v)
          ? v
          : 'dashboard'
      );
      loadTodayFx();
    },
    [loadTodayFx, persistData, updateUI]
  );

  const loadCloudAccount = useCallback(
    async currentUser => {
      setGateMode('loading');
      setLoadingMessage('Loading your cloud portfolio…');
      setAuthError('');
      try {
        const record = await getUserRecord(currentUser.uid);
        if (!record || (!record.profile && !record.portfolio)) {
          encryptedEnvelopeRef.current = null;
          setProfileMeta(null);
          setData(null);
          setGateMode('setup');
          return;
        }

        const metaObj = record.profile || {
          name: currentUser.displayName || 'Profile',
          color: AVATAR_COLORS[0],
          enc: !!record.portfolio?.__enc,
        };

        if (record.portfolio?.__enc) {
          if (!CRYPTO_OK) {
            throw new Error(
              'This portfolio is encrypted with a passcode, which requires HTTPS or localhost.'
            );
          }
          encryptedEnvelopeRef.current = record.portfolio;
          setProfileMeta(metaObj);
          setData(null);
          setGateMode('unlock');
          return;
        }

        encryptedEnvelopeRef.current = null;
        const loaded = migrate(record.portfolio || newData());
        startApp(currentUser.uid, loaded, metaObj, null, null);
      } catch (err) {
        setAuthError(getDatabaseErrorMessage(err, 'load your portfolio'));
        setGateMode('error');
      }
    },
    [startApp]
  );

  // Firebase Auth listener
  useEffect(() => {
    if (!isFirebaseConfigured || !auth) {
      setGateMode('auth');
      return;
    }

    configureAuthPersistence().catch(err => {
      setAuthError(err.message);
    });

    getRedirectResult(auth).catch(err => {
      if (err?.code !== 'auth/popup-closed-by-user') {
        setAuthError(err.message);
      }
    });

    const unsubscribe = onAuthStateChanged(
      auth,
      currentUser => {
        if (!currentUser) {
          keyRef.current = null;
          saltRef.current = null;
          encryptedEnvelopeRef.current = null;
          lastSyncedJsonRef.current = '';
          setUser(null);
          setProfileMeta(null);
          setData(null);
          setModal(null);
          setAuthError('');
          setGateMode('auth');
          return;
        }
        setUser(currentUser);
        loadCloudAccount(currentUser);
      },
      err => {
        setAuthError(err.message);
        setGateMode('auth');
      }
    );

    return () => unsubscribe();
  }, [loadCloudAccount]);

  // Real-time cloud sync when inside the app
  useEffect(() => {
    if (!user?.uid || !data) return;
    const unsubscribe = subscribeToUserPortfolio(
      user.uid,
      async remoteVal => {
        if (!remoteVal) return;
        try {
          if (remoteVal.__enc) {
            encryptedEnvelopeRef.current = remoteVal;
            if (!keyRef.current) return;
            const decrypted = await decryptJSON(remoteVal, keyRef.current);
            const migrated = migrate(decrypted);
            const json = JSON.stringify(migrated);
            if (json !== lastSyncedJsonRef.current) {
              lastSyncedJsonRef.current = json;
              setData(migrated);
            }
          } else {
            encryptedEnvelopeRef.current = null;
            const migrated = migrate(remoteVal);
            const json = JSON.stringify(migrated);
            if (json !== lastSyncedJsonRef.current) {
              lastSyncedJsonRef.current = json;
              setData(migrated);
            }
          }
        } catch {
          // If remote encryption key changed on another device, lock and prompt unlock
          keyRef.current = null;
          saltRef.current = null;
          setData(null);
          setGateMode('unlock');
        }
      },
      err => {
        toast(err.message, 'warn', 4000);
      }
    );
    return () => unsubscribe();
  }, [user?.uid, !!data, toast]);

  const handleSignInWithGoogle = useCallback(async () => {
    if (!auth) {
      setAuthError('Firebase is not configured. Add your .env values first.');
      return;
    }
    setAuthError('');
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      if (
        err.code === 'auth/popup-blocked' ||
        err.code === 'auth/operation-not-supported-in-this-environment'
      ) {
        try {
          await signInWithRedirect(auth, googleProvider);
        } catch (redirectErr) {
          setAuthError(redirectErr.message);
        }
        return;
      }
      if (err.code !== 'auth/popup-closed-by-user') {
        setAuthError(err.message);
      }
    }
  }, []);

  const handleInstallApp = useCallback(async () => {
    setSidebarOpen(false);
    if (pwa.canInstall) {
      const outcome = await promptInstall();
      if (outcome === 'accepted') {
        toast('FinRack installed!');
      }
      return;
    }
    setModal({ type: 'installGuide', props: { isIos: pwa.isIos } });
  }, [pwa.canInstall, pwa.isIos, toast]);

  const handleSignOut = useCallback(async () => {
    setModal(null);
    setSidebarOpen(false);
    keyRef.current = null;
    saltRef.current = null;
    encryptedEnvelopeRef.current = null;
    lastSyncedJsonRef.current = '';
    setData(null);
    setProfileMeta(null);
    setView('dashboard');
    if (auth) {
      await signOut(auth);
    }
  }, []);

  const handleCreateCloudPortfolio = useCallback(
    async (name, initData, pass) => {
      const currentUser = userRef.current;
      if (!currentUser) throw new Error('Not signed in.');

      const metaObj = {
        name: name.slice(0, 40),
        email: currentUser.email || '',
        color: AVATAR_COLORS[0],
        enc: !!pass,
        createdAt: new Date().toISOString(),
      };
      const migrated = migrate(initData);
      let key = null;
      let salt = null;
      if (pass) {
        salt = crypto.getRandomValues(new Uint8Array(16));
        key = await deriveKey(pass, salt);
      }
      const payload = key ? await encryptJSON(migrated, key, salt) : migrated;
      if (key) encryptedEnvelopeRef.current = payload;
      else encryptedEnvelopeRef.current = null;

      await saveUserRecord(currentUser.uid, metaObj, payload);
      LS.set(K.data(currentUser.uid), payload);
      startApp(currentUser.uid, migrated, metaObj, key, salt);
      toast(`Welcome, ${metaObj.name}!`);
    },
    [startApp, toast]
  );

  const handleUnlock = useCallback(
    async pass => {
      const currentUser = userRef.current;
      const env = encryptedEnvelopeRef.current;
      if (!currentUser || !env) throw new Error('No encrypted portfolio found.');
      const salt = b64d(env.salt);
      const key = await deriveKey(pass, salt);
      let decrypted;
      try {
        decrypted = await decryptJSON(env, key);
      } catch {
        throw new Error('Incorrect passcode. Try again.');
      }
      const metaObj = profileMeta || {
        name: currentUser.displayName || 'Profile',
        color: AVATAR_COLORS[0],
        enc: true,
      };
      startApp(currentUser.uid, migrate(decrypted), metaObj, key, salt);
    },
    [profileMeta, startApp]
  );

  const lockPortfolio = useCallback(() => {
    setModal(null);
    setSidebarOpen(false);
    setView('dashboard');
    keyRef.current = null;
    saltRef.current = null;
    setData(null);
    setGateMode('unlock');
  }, []);

  const confirmDialog = useCallback((title, message, { ok = 'Confirm', danger = false } = {}) => {
    return new Promise(res => {
      setModal({
        type: 'confirm',
        props: {
          title,
          message,
          ok,
          danger,
          onConfirm: () => {
            setModal(null);
            res(true);
          },
          onCancel: () => {
            setModal(null);
            res(false);
          },
        },
      });
    });
  }, []);

  const passPrompt = useCallback((title, sub = '') => {
    return new Promise(res => {
      setModal({
        type: 'passPrompt',
        props: {
          title,
          sub,
          onSubmit: pass => {
            setModal(null);
            res(pass);
          },
          onCancel: () => {
            setModal(null);
            res(null);
          },
        },
      });
    });
  }, []);

  const updateMeta = useCallback(
    async patch => {
      const currentUser = userRef.current;
      if (!currentUser) return;
      const nextMeta = Object.assign({}, profileMeta || {}, patch);
      setProfileMeta(nextMeta);
      try {
        await saveUserProfile(currentUser.uid, nextMeta);
      } catch (e) {
        toast(getDatabaseErrorMessage(e, 'update profile'), 'error');
      }
    },
    [profileMeta, toast]
  );

  const commitData = useCallback(
    nextData => {
      const currentUser = userRef.current;
      if (!currentUser) return Promise.resolve();
      const res = recordSnapshot(nextData, false);
      const finalData = res.data;
      setData(finalData);
      return persistData(currentUser.uid, finalData);
    },
    [persistData]
  );

  const saveOnly = useCallback(
    nextData => {
      const currentUser = userRef.current;
      if (!currentUser) return Promise.resolve();
      setData(nextData);
      return persistData(currentUser.uid, nextData);
    },
    [persistData]
  );

  const go = useCallback(targetView => {
    skipRestoreScrollRef.current = true;
    setView(targetView);
    setSidebarOpen(prev => {
      if (!prev) {
        skipRestoreScrollRef.current = false;
        window.scrollTo({ top: 0 });
      }
      return false;
    });
  }, []);

  const exportBackup = useCallback(
    async encrypted => {
      const currentUser = userRef.current;
      if (!currentUser) return;
      const now = new Date().toISOString();
      const nextData = Object.assign({}, data, { lastBackup: now });
      setData(nextData);
      await persistData(currentUser.uid, nextData);

      const name = profileMeta?.name || 'profile';
      const payload = {
        app: 'FinRack',
        schema: 1,
        exportedAt: now,
        profileName: name,
        data: nextData,
      };
      const out =
        encrypted && keyRef.current
          ? Object.assign(
              { app: 'FinRack', profileName: name, exportedAt: now },
              await encryptJSON(payload, keyRef.current, saltRef.current)
            )
          : payload;
      const blob = new Blob([JSON.stringify(out, null, encrypted ? 0 : 2)], {
        type: 'application/json',
      });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = `finrack-${name
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')}-${todayISO()}${encrypted ? '-encrypted' : ''}.json`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(a.href), 2000);
      toast('Backup downloaded');
    },
    [data, persistData, profileMeta?.name, toast]
  );

  const importFlow = useCallback(
    ({ fromGate = false } = {}) => {
      const inp = document.createElement('input');
      inp.type = 'file';
      inp.accept = 'application/json,.json';
      inp.onchange = async () => {
        const f = inp.files[0];
        if (!f) return;
        try {
          let obj = JSON.parse(await f.text());
          if (obj.__enc) {
            if (!CRYPTO_OK) {
              throw new Error('Encrypted backups need a secure context (https or localhost).');
            }
            const pass = await passPrompt(
              'Encrypted backup',
              'Enter the passcode this backup was created with.'
            );
            if (pass == null) return;
            try {
              obj = await decryptJSON(obj, await deriveKey(pass, b64d(obj.salt)));
            } catch {
              throw new Error('Incorrect passcode for this backup.');
            }
          }
          const importedData = migrate(JSON.parse(JSON.stringify(obj.data || obj)));
          if (!importedData.sections.length && !importedData.holdings.length) {
            throw new Error('This file has no FinRack sections or holdings.');
          }
          const name = obj.profileName || userRef.current?.displayName || 'Imported';
          if (fromGate) {
            await handleCreateCloudPortfolio(name, importedData, '');
            toast(
              `Imported ${importedData.sections.length} sections to your cloud account. Set a passcode in Settings if needed.`,
              'ok',
              4500
            );
            return;
          }
          setModal({
            type: 'import',
            props: {
              name,
              sectionsCount: importedData.sections.length,
              historyCount: importedData.history.length,
              onReplace: async () => {
                setModal(null);
                const ok = await confirmDialog(
                  'Replace data?',
                  <>
                    All current data in <b>{profileMeta?.name}</b> will be overwritten.
                  </>,
                  { ok: 'Replace', danger: true }
                );
                if (!ok) return;
                const seeded = seedHistory(importedData);
                await saveOnly(seeded.data);
                setView('dashboard');
                toast('Backup restored to cloud');
              },
            },
          });
        } catch (x) {
          toast(x.message || 'Could not read this file.', 'error', 4500);
        }
      };
      inp.click();
    },
    [confirmDialog, handleCreateCloudPortfolio, passPrompt, profileMeta?.name, saveOnly, toast]
  );

  // Modal triggers
  const openValuesModal = secId => {
    setModal({ type: 'values', props: { secId } });
  };

  const openSectionModal = (secId = null) => {
    setSidebarOpen(false);
    setModal({ type: 'section', props: { secId } });
  };

  const handleSaveValues = ({ sec, inv, cur, dmv, date, fx, notes }) => {
    const hs = holdingsOf(sec.id, data);
    const has = hs.length > 0;
    const others = data.holdings.filter(h => h.sectionId !== sec.id);
    const nextHoldings =
      inv > 0 || cur > 0
        ? [
            ...others,
            {
              id: has ? hs[0].id : uid(),
              sectionId: sec.id,
              name: sec.name,
              ticker: '',
              invested: inv,
              investedDate: date,
              investedFx: fx,
              current: cur,
              currentDate: date,
              currentFx: fx,
              notes,
              updatedAt: new Date().toISOString(),
            },
          ]
        : others;

    const nextSections = sec.hasDemat
      ? data.sections.map(s =>
          s.id === sec.id ? { ...s, demat: { amount: dmv, date, fx } } : s
        )
      : data.sections;

    commitData({ ...data, holdings: nextHoldings, sections: nextSections });
    setModal(null);
    toast(`${sec.name} updated`);
  };

  const handleClearValues = async sec => {
    setModal(null);
    const ok = await confirmDialog(
      'Clear values?',
      <>
        This clears the current values of <b>{sec.name}</b>. Past history records are not affected.
      </>,
      { ok: 'Clear values', danger: true }
    );
    if (!ok) return;
    const nextHoldings = data.holdings.filter(h => h.sectionId !== sec.id);
    const nextSections = sec.hasDemat
      ? data.sections.map(s =>
          s.id === sec.id ? { ...s, demat: { amount: 0, date: todayISO(), fx: null } } : s
        )
      : data.sections;
    commitData({ ...data, holdings: nextHoldings, sections: nextSections });
    toast('Values cleared');
  };

  const handleSaveSection = ({ sec, name, market, type, hasDemat }) => {
    let nextSections;
    if (sec) {
      nextSections = data.sections.map(s =>
        s.id === sec.id ? { ...s, name, market, type, hasDemat } : s
      );
    } else {
      const created = newSection(name, market, type, hasDemat);
      nextSections = [...data.sections, created];
      setView('section:' + created.id);
    }
    commitData({ ...data, sections: nextSections });
    setModal(null);
    toast(sec ? 'Section saved' : 'Section added');
  };

  const handleDeleteSection = async sec => {
    setModal(null);
    const ok = await confirmDialog(
      'Delete section?',
      <>
        <b>{sec.name}</b> and its current values will be permanently deleted. Past history records
        keep their copy.
      </>,
      { ok: 'Delete section', danger: true }
    );
    if (!ok) return;
    const nextSections = data.sections.filter(s => s.id !== sec.id);
    const nextHoldings = data.holdings.filter(h => h.sectionId !== sec.id);
    commitData({ ...data, sections: nextSections, holdings: nextHoldings });
    if (view === 'section:' + sec.id) setView('dashboard');
    toast('Section deleted');
  };

  const handleVerifyOldPass = async oldPass => {
    const env = encryptedEnvelopeRef.current || LS.get(K.data(user.uid), null);
    if (!env || !env.__enc) return true;
    try {
      const k = await deriveKey(oldPass, b64d(env.salt));
      await decryptJSON(env, k);
      return true;
    } catch {
      return false;
    }
  };

  const handlePassComplete = async (mode, newPass) => {
    const currentUser = userRef.current;
    if (!currentUser) return;
    if (newPass) {
      const salt = crypto.getRandomValues(new Uint8Array(16));
      const key = await deriveKey(newPass, salt);
      keyRef.current = key;
      saltRef.current = salt;
      await updateMeta({ enc: true });
      await persistData(currentUser.uid, data, key, salt);
    } else {
      keyRef.current = null;
      saltRef.current = null;
      await updateMeta({ enc: false });
      await persistData(currentUser.uid, data, null, null);
    }
    setModal(null);
    toast(mode === 'remove' ? 'Passcode removed' : 'Passcode saved — cloud data encrypted');
  };

  const handleSnapNow = () => {
    const res = recordSnapshot(data, true);
    if (!res.rec) {
      toast('Add a holding or demat cash first', 'warn');
      return;
    }
    saveOnly(res.data);
    toast(`Saved to history · ${fmtMonth(res.rec.period)}`);
  };

  const handleDeleteCloudData = async () => {
    const currentUser = userRef.current;
    if (!currentUser) return;
    const ok = await confirmDialog(
      'Delete cloud data?',
      <>
        This permanently erases <b>{profileMeta?.name}</b>'s portfolio from Firebase and this
        device. Export a backup first if you might need it.
      </>,
      { ok: 'Delete forever', danger: true }
    );
    if (!ok) return;
    try {
      await deleteUserRecord(currentUser.uid);
      LS.del(K.data(currentUser.uid));
      keyRef.current = null;
      saltRef.current = null;
      encryptedEnvelopeRef.current = null;
      lastSyncedJsonRef.current = '';
      setData(null);
      setProfileMeta(null);
      setGateMode('setup');
      toast('Cloud data deleted');
    } catch (err) {
      toast(getDatabaseErrorMessage(err, 'delete your cloud data'), 'error');
    }
  };

  const baseCur = data ? data.settings.base : 'INR';
  const activeSection =
    data && view.startsWith('section:')
      ? data.sections.find(s => 'section:' + s.id === view)
      : null;

  useEffect(() => {
    if (data && view.startsWith('section:') && !activeSection) {
      setView('dashboard');
    }
  }, [data, view, activeSection]);

  const renderModal = () => {
    if (!modal) return null;
    const close = () => setModal(null);

    if (modal.type === 'confirm') {
      const { title, message, ok, danger, onConfirm, onCancel } = modal.props;
      return (
        <ConfirmModal
          title={title}
          message={message}
          ok={ok}
          danger={danger}
          onConfirm={onConfirm}
          onClose={onCancel}
        />
      );
    }
    if (modal.type === 'passPrompt') {
      const { title, sub, onSubmit, onCancel } = modal.props;
      return (
        <PassPromptModal
          title={title}
          sub={sub}
          onSubmit={onSubmit}
          onClose={onCancel}
        />
      );
    }
    if (modal.type === 'values' && data) {
      const sec = data.sections.find(s => s.id === modal.props.secId);
      if (!sec) return null;
      return (
        <ValuesModal
          sec={sec}
          holdings={holdingsOf(sec.id, data)}
          todayFx={todayFx}
          onSave={handleSaveValues}
          onClear={handleClearValues}
          onClose={close}
        />
      );
    }
    if (modal.type === 'section' && data) {
      const sec = modal.props.secId
        ? data.sections.find(s => s.id === modal.props.secId)
        : null;
      const cnt = sec ? holdingsOf(sec.id, data).length : 0;
      return (
        <SectionModal
          sec={sec}
          holdingsCount={cnt}
          onSave={handleSaveSection}
          onDelete={handleDeleteSection}
          onClose={close}
        />
      );
    }
    if (modal.type === 'pass') {
      return (
        <PassModal
          mode={modal.props.mode}
          onVerifyOld={handleVerifyOldPass}
          onComplete={newPass => handlePassComplete(modal.props.mode, newPass)}
          onClose={close}
        />
      );
    }
    if (modal.type === 'rename') {
      return (
        <RenameModal
          currentName={profileMeta?.name}
          onSave={async newName => {
            await updateMeta({ name: newName });
            close();
            toast('Profile renamed');
          }}
          onClose={close}
        />
      );
    }
    if (modal.type === 'histView' && data) {
      const r = data.history.find(x => x.id === modal.props.id);
      if (!r) return null;
      return (
        <HistoryViewModal
          record={r}
          baseCur={baseCur}
          todayFx={todayFx}
          onDeleteClick={id => setModal({ type: 'histDel', props: { id } })}
          onClose={close}
        />
      );
    }
    if (modal.type === 'histDel' && data) {
      const r = data.history.find(x => x.id === modal.props.id);
      if (!r) return null;
      return (
        <HistoryDeleteModal
          record={r}
          baseCur={baseCur}
          todayFx={todayFx}
          onConfirmDelete={id => {
            const nextData = {
              ...data,
              history: data.history.filter(x => x.id !== id),
            };
            saveOnly(nextData);
            close();
            toast(`${fmtMonth(r.period)} deleted from history`);
          }}
          onClose={close}
        />
      );
    }
    if (modal.type === 'import') {
      const { name, sectionsCount, historyCount, onReplace } = modal.props;
      return (
        <ImportModal
          name={name}
          sectionsCount={sectionsCount}
          historyCount={historyCount}
          onReplace={onReplace}
          onClose={close}
        />
      );
    }
    if (modal.type === 'installGuide') {
      return <InstallGuideModal isIos={modal.props.isIos} onClose={close} />;
    }
    return null;
  };

  return (
    <>
      {!data ? (
        <Gate
          mode={gateMode}
          user={user}
          profileMeta={profileMeta}
          authError={authError}
          loadingMessage={loadingMessage}
          isDark={isDark}
          canInstall={!pwa.isInstalled && pwa.canInstall}
          onToggleTheme={toggleTheme}
          onInstallApp={handleInstallApp}
          onSignInWithGoogle={handleSignInWithGoogle}
          onSignOut={handleSignOut}
          onUnlock={handleUnlock}
          onCreate={(name, base, pass) => handleCreateCloudPortfolio(name, newData(base), pass)}
          onImport={() => importFlow({ fromGate: true })}
          onRetryLoad={() => user && loadCloudAccount(user)}
          onForgot={async () => {
            const ok = await confirmDialog(
              'Reset encrypted portfolio?',
              <>
                Passcodes can't be recovered — the cloud data is encrypted with it. Resetting{' '}
                <b>{profileMeta?.name || 'your portfolio'}</b> permanently erases its encrypted
                data from Firebase. If you have a backup file, you can import it afterwards.
              </>,
              { ok: 'Reset portfolio', danger: true }
            );
            if (ok && user) {
              try {
                await deleteUserRecord(user.uid);
                LS.del(K.data(user.uid));
                encryptedEnvelopeRef.current = null;
                setProfileMeta(null);
                setGateMode('setup');
                toast('Portfolio reset');
              } catch (err) {
                toast(getDatabaseErrorMessage(err, 'reset your portfolio'), 'error');
              }
            }
          }}
        />
      ) : (
        <div id="app">
          <Sidebar
            open={sidebarOpen}
            view={view}
            sections={data.sections}
            profileMeta={profileMeta || {}}
            showInstall={!pwa.isInstalled && (pwa.canInstall || pwa.isIos)}
            onNav={go}
            onAddSection={() => openSectionModal(null)}
            onInstallApp={handleInstallApp}
            onLockOrSignOut={() => {
              if (profileMeta?.enc) lockPortfolio();
              else handleSignOut();
            }}
          />
          <div
            className={`scrim ${sidebarOpen ? 'on' : ''}`}
            id="scrim"
            onClick={() => setSidebarOpen(false)}
          />
          <div className="main-wrap">
            <Topbar
              view={view}
              sections={data.sections}
              baseCur={baseCur}
              todayFx={todayFx}
              todayFxSrc={todayFxSrc}
              isDark={isDark}
              onOpenSidebar={() => setSidebarOpen(true)}
              onSetBase={cur => saveOnly({ ...data, settings: { ...data.settings, base: cur } })}
              onToggleTheme={toggleTheme}
            />
            <main id="main">
              {view === 'dashboard' ? (
                <DashboardView
                  data={data}
                  profileMeta={profileMeta || {}}
                  withDemat={ui.withDemat}
                  baseCur={baseCur}
                  todayFx={todayFx}
                  onToggleDemat={v => updateUI({ withDemat: v })}
                  onNav={go}
                  onUpdateValues={openValuesModal}
                  onAddSection={() => openSectionModal(null)}
                />
              ) : view === 'aggregation' ? (
                <AggregationView data={data} baseCur={baseCur} todayFx={todayFx} />
              ) : view === 'history' ? (
                <HistoryView
                  data={data}
                  baseCur={baseCur}
                  todayFx={todayFx}
                  histScope={ui.histScope}
                  withDemat={ui.withDemat}
                  onSetHistScope={v => updateUI({ histScope: v })}
                  onToggleDemat={v => updateUI({ withDemat: v })}
                  onSnapNow={handleSnapNow}
                  onViewRecord={id => setModal({ type: 'histView', props: { id } })}
                  onDeleteRecord={id => setModal({ type: 'histDel', props: { id } })}
                />
              ) : view === 'settings' ? (
                <SettingsView
                  data={data}
                  user={user}
                  profileMeta={profileMeta || {}}
                  baseCur={baseCur}
                  theme={ui.theme}
                  pwa={pwa}
                  onRenameProfile={() => setModal({ type: 'rename', props: {} })}
                  onSetBase={cur =>
                    saveOnly({ ...data, settings: { ...data.settings, base: cur } })
                  }
                  onSetTheme={t => updateUI({ theme: t })}
                  onSetPass={() => setModal({ type: 'pass', props: { mode: 'set' } })}
                  onChangePass={() => setModal({ type: 'pass', props: { mode: 'change' } })}
                  onRemovePass={() => setModal({ type: 'pass', props: { mode: 'remove' } })}
                  onLock={lockPortfolio}
                  onSignOut={handleSignOut}
                  onAddSection={() => openSectionModal(null)}
                  onEditSection={secId => openSectionModal(secId)}
                  onExport={exportBackup}
                  onImport={() => importFlow()}
                  onRefreshFx={async () => {
                    const r = await loadTodayFx(true);
                    toast(
                      r ? `USD/INR ₹${r.rate} · ${r.src}` : 'Could not reach rate providers',
                      r ? 'ok' : 'warn'
                    );
                  }}
                  onClearFx={() => {
                    FX.clear();
                    toast('Rate cache cleared');
                    loadTodayFx();
                  }}
                  onInstallApp={handleInstallApp}
                  onApplyUpdate={applyPwaUpdate}
                  onDeleteProfile={handleDeleteCloudData}
                />
              ) : activeSection ? (
                <SectionView
                  sec={activeSection}
                  data={data}
                  baseCur={baseCur}
                  todayFx={todayFx}
                  onEditSection={openSectionModal}
                  onUpdateValues={openValuesModal}
                />
              ) : null}
            </main>
          </div>
        </div>
      )}
      {renderModal()}
      <ToastContainer toasts={toasts} />
    </>
  );
}
