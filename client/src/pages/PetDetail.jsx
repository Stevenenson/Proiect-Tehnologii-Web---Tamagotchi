import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useGame } from '../game.jsx';
import PetAvatar, { SPECIES_LABEL } from '../components/PetAvatar.jsx';
import { VitalsPanel } from '../components/Vitals.jsx';
import { VitalIcon, BedIcon, SunIcon } from '../components/VitalIcons.jsx';
import SpeedControl from '../components/SpeedControl.jsx';
import { STATUS_CHIP } from './PetList.jsx';
import Scene, { SCENE_INFO } from '../components/Scene.jsx';
import TreatCatch from '../components/TreatCatch.jsx';
import HistoryChart from '../components/HistoryChart.jsx';
import { Toy } from '../components/PetAvatar.jsx';

const MESSAGE = {
  happy: (n) => `${n} is feeling pawsome!`,
  hungry: (n) => `${n}’s tummy is rumbling… some food would help.`,
  thirsty: (n) => `${n} is thirsty. A bowl of water, please!`,
  tired: (n) => `${n} is getting sleepy. Time for bed?`,
  exhausted: (n) => `${n} is completely worn out. Food, water and some sleep, please!`,
  dirty: (n) => `${n} rolled in the mud. Bath time!`,
  sick: (n) => `${n} feels sick. Some Vet Medicine will make it all better.`,
};

const ACTIONS = [
  { id: 'feed', label: 'Feed', pop: '🍖', hint: '+3 food' },
  { id: 'water', label: 'Water', pop: '💧', hint: '+3 water' },
  { id: 'bath', label: 'Bath', pop: '🫧', hint: 'Hygiene to 10' },
];
const ACTION_ICON = { feed: ['food', '#FFA36C'], water: ['water', '#6EC3EE'], bath: ['hygiene', '#B79CEB'] };
const hh = (h) => `${String(h).padStart(2, '0')}:00`;

const PATS_PER_CUDDLE = 5;
// Progressive disclosure: one group of cards at a time instead of a very long column.
const TABS = [
  { id: 'care', label: 'Care', emoji: '🍖' },
  { id: 'play', label: 'Play', emoji: '🎾' },
  { id: 'home', label: 'Home', emoji: '🏡' },
  { id: 'diary', label: 'Diary', emoji: '📈' },
];

const sleepMessage = (p) => (p.status === 'hungry' || p.status === 'thirsty'
  ? `${p.name} is sleeping, but is too ${p.status} to rest well. You can feed them in bed.`
  : `Shhh… ${p.name} is sleeping (${p.energy}/10 energy) and will wake up when fully rested.`);

export default function PetDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { pets, inventory, catalog, run, toast } = useGame();
  const pet = pets.find((p) => p.id === id);
  const [pops, setPops] = useState([]);
  const [joyUntil, setJoyUntil] = useState(0);
  const [busy, setBusy] = useState(false);
  const [, force] = useState(0);
  const [bathUntil, setBathUntil] = useState(0);
  const [playUntil, setPlayUntil] = useState(0);
  const [gameOpen, setGameOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const [tab, setTab] = useState(() => { try { return localStorage.getItem('pawsome_tab') || 'care'; } catch { return 'care'; } });
  useEffect(() => { try { localStorage.setItem('pawsome_tab', tab); } catch { /* private mode */ } }, [tab]);
  // Focal moment: when the pet reaches a new life stage it grows in place, with a few sparkles.
  const stageId = pet?.stage?.id;
  const prevStage = useRef(stageId);
  const [growing, setGrowing] = useState(false);
  useEffect(() => {
    if (prevStage.current && stageId && prevStage.current !== stageId) {
      setGrowing(true);
      const t = setTimeout(() => setGrowing(false), 1600);
      prevStage.current = stageId;
      return () => clearTimeout(t);
    }
    prevStage.current = stageId;
    return undefined;
  }, [stageId]);
  const onTabKey = (e) => {
    const i = TABS.findIndex((t) => t.id === tab);
    const next = e.key === 'ArrowRight' ? (i + 1) % TABS.length : e.key === 'ArrowLeft' ? (i + TABS.length - 1) % TABS.length : -1;
    if (next < 0) return;
    e.preventDefault();
    setTab(TABS[next].id);
    document.getElementById(`tab-${TABS[next].id}`)?.focus();
  };
  useEffect(() => {
    const until = Math.max(bathUntil, playUntil);
    if (until <= Date.now()) return;
    const t = setTimeout(() => force((n) => n + 1), until - Date.now());
    return () => clearTimeout(t);
  }, [bathUntil, playUntil]);

  // Re-render when the joy animation ends.
  useEffect(() => {
    if (!joyUntil) return;
    const t = setTimeout(() => force((n) => n + 1), joyUntil - Date.now());
    return () => clearTimeout(t);
  }, [joyUntil]);

  // Cuddles: 5 pats fill the hearts meter and earn coins (once per minute per pet, checked by the server).
  const [pats, setPats] = useState(0);
  const patReset = useRef(null);
  const [cuddleReadyAt, setCuddleReadyAt] = useState(0);
  const [playReadyAt, setPlayReadyAt] = useState(0);
  const [gameReadyAt, setGameReadyAt] = useState(0);
  const playIn = pet?.playReadyInMs;
  const gameIn = pet?.gameReadyInMs;
  useEffect(() => { if (playIn != null) setPlayReadyAt(Date.now() + playIn); }, [playIn]);
  useEffect(() => { if (gameIn != null) setGameReadyAt(Date.now() + gameIn); }, [gameIn]);
  const readyIn = pet?.cuddleReadyInMs;
  useEffect(() => { if (readyIn != null) setCuddleReadyAt(Date.now() + readyIn); }, [readyIn]);
  const cooling = cuddleReadyAt > Date.now();
  const anyCooling = cooling || playReadyAt > Date.now() || gameReadyAt > Date.now();
  useEffect(() => {
    if (!anyCooling) return;
    const t = setInterval(() => force((n) => n + 1), 1000);
    return () => clearInterval(t);
  }, [anyCooling]);
  useEffect(() => () => clearTimeout(patReset.current), []);

  if (!pet) {
    return (
      <div className="card empty-state">
        <h2>We couldn’t find that pet</h2>
        <Link to="/" className="btn btn-primary">Back to my pets</Link>
      </div>
    );
  }

  const celebrate = (emoji) => {
    const pid = Math.random();
    setPops((p) => [...p, { id: pid, emoji }]);
    setTimeout(() => setPops((p) => p.filter((x) => x.id !== pid)), 1200);
    setJoyUntil(Date.now() + 1500);
  };

  const act = async (path, body, emoji, method) => {
    setBusy(true);
    const res = await run(path, body, method);
    setBusy(false);
    if (res && emoji) celebrate(emoji);
    return res;
  };

  const item = (itemId) => catalog.find((c) => c.id === itemId);
  const consumables = inventory.filter((i) => item(i.itemId)?.type === 'consumable');
  const wardrobe = inventory.filter((i) => item(i.itemId)?.type === 'accessory');
  const playing = Date.now() < playUntil;
  const bathing = Date.now() < bathUntil;
  const mood = (Date.now() < joyUntil || playing) && !pet.asleep && !pet.sick ? 'joy' : pet.status;
  const medicine = inventory.find((i) => i.itemId === 'medicine');
  const secs = (at) => Math.max(0, Math.ceil((at - Date.now()) / 1000));
  const playWait = secs(playReadyAt);
  const gameWait = secs(gameReadyAt);
  const shareUrl = pet.shareToken ? `${window.location.origin}/visit/${pet.shareToken}` : null;

  const doAction = async (a) => {
    const res = await act(`/pets/${pet.id}/${a.id}`, undefined, a.pop);
    if (res && a.id === 'bath') setBathUntil(Date.now() + 2200);
  };
  const playToy = async (toyId) => {
    setBusy(true);
    const res = await run(`/pets/${pet.id}/toys/play`, { toyId });
    setBusy(false);
    if (!res) return;
    setPlayUntil(Date.now() + 2000);
    setPlayReadyAt(Date.now() + res.waitMs);
    if (res.earned) {
      celebrate('🪙');
      toast(`${pet.name} had fun! +${res.earned} Paw Coins 🪙`, 'good');
    } else {
      celebrate('🎾');
    }
  };
  const copyShare = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      window.prompt('Copy this link:', shareUrl);
    }
  };
  const chip = pet.asleep ? STATUS_CHIP.sleeping : STATUS_CHIP[pet.status];
  const hasBed = pet.upgrades.includes('cozy_bed');
  const hasBowl = pet.upgrades.includes('auto_bowl');
  const full = pet.energy >= 10;
  const toggleBed = () => act(`/pets/${pet.id}/${pet.asleep ? 'wake' : 'sleep'}`, undefined, pet.asleep ? '☀️' : '💤');

  const cuddle = async () => {
    if (pet.asleep) {
      celebrate('💤');
      setJoyUntil(0);
      return;
    }
    celebrate(['💖', '💕', '🥰', '✨'][Math.floor(Math.random() * 4)]);
    if (cooling || pats >= PATS_PER_CUDDLE) return; // still lovely, just no coins right now
    clearTimeout(patReset.current);
    const next = pats + 1;
    setPats(next);
    if (next < PATS_PER_CUDDLE) {
      patReset.current = setTimeout(() => setPats(0), 4000); // stop petting and the meter empties
      return;
    }
    const res = await run(`/pets/${pet.id}/cuddle`);
    setPats(0);
    if (!res) return;
    setCuddleReadyAt(Date.now() + res.waitMs);
    if (res.earned) {
      celebrate('🪙');
      toast(`${pet.name} loves cuddles! +${res.earned} Paw Coins 🪙`, 'good');
    }
  };
  const secondsLeft = Math.ceil((cuddleReadyAt - Date.now()) / 1000);

  const remove = async () => {
    if (!window.confirm(`Rehome ${pet.name}? ${pet.name} will leave your home for good, together with their places, toys and upgrades. This can’t be undone.`)) return;
    if (await run(`/pets/${pet.id}`, undefined, 'DELETE')) navigate('/');
  };

  return (
    <section className="detail">
      <Link to="/" className="back-link">← All pets</Link>
      <div className="detail-grid">
        <div className={`card stage status-${pet.status} ${pet.asleep ? 'is-asleep' : ''}`}>
          <div className="stage-top">
            <span className={`chip ${chip.cls}`}>{chip.text}</span>
            <span className={`chip ${pet.night ? 'chip-night' : 'chip-day'}`} title="Game clock. Night is 21:00–06:00: pets sleep better at night (+1 energy per hour in bed).">
              {pet.night ? '🌙' : '☀️'} {hh(pet.hour)}
            </span>
            {pet.speed > 1 && <span className="chip chip-speed" title="Time runs faster for this pet">{pet.speed}x speed</span>}
          </div>
          <div className="scene-frame stage-scene">
          <Scene id={pet.scene} night={pet.night} />
          <button className={`stage-pet ${growing ? 'is-growing' : ''}`} onClick={cuddle} title={pet.asleep ? `${pet.name} is sleeping` : `Give ${pet.name} a cuddle`}
            aria-label={pet.asleep ? `${pet.name} is sleeping` : `Cuddle ${pet.name}`}>
            <PetAvatar species={pet.species} mood={mood} asleep={pet.asleep} bed={hasBed ? 'cozy' : 'basic'}
              accessories={pet.accessories} bowl={hasBowl ? (pet.bowlOn ? 'on' : 'off') : null} size={280}
              stage={pet.stage.id} muddy={pet.hygiene <= 3 && !bathing} toy={pet.asleep ? null : pet.activeToy} playing={playing} bathing={bathing} />
            {pops.map((p) => <span key={p.id} className="pop">{p.emoji}</span>)}
            {growing && (
              <span className="grow-sparkles" aria-hidden="true">
                {['12%', '30%', '50%', '70%', '88%'].map((x, i) => <span key={x} style={{ left: x, '--d': `${i * 90}ms` }}>✨</span>)}
              </span>
            )}
          </button>
          </div>
          <h1 className={`pet-name ${pet.name.length > 12 ? 'is-long' : ''}`}>{pet.name}</h1>
          <p className="muted" title="Your pet grows one day older every 6 game hours, but only while food and water stay above 3.">
            {SPECIES_LABEL[pet.species]} · Age: {pet.age} {pet.age === 1 ? 'day' : 'days'}
          </p>
          <p className="stage-line">
            <span className={`chip chip-stage stage-${pet.stage.id}`}>{pet.stage.id === 'baby' ? '🍼' : pet.stage.id === 'young' ? '🌱' : '🌳'} {pet.stage.label}</span>
            <span className="muted small">
              {pet.stage.next ? `Grows into ${pet.stage.next.label === 'Adult' ? 'an adult' : 'a young'} pet in ${pet.stage.next.inDays} ${pet.stage.next.inDays === 1 ? 'day' : 'days'} (+25 🪙)` : 'All grown up!'}
            </span>
          </p>
          {pet.asleep ? (
            <p className="cuddle-hint small">Shh… let them sleep</p>
          ) : cooling ? (
            <p className="cuddle-hint small is-done">💗 {pet.name} feels loved · next cuddle reward in {secondsLeft}s</p>
          ) : (
            <div className="cuddle-meter" aria-live="polite">
              <span className="cuddle-hearts" aria-label={`${pats} of ${PATS_PER_CUDDLE} pats`}>
                {Array.from({ length: PATS_PER_CUDDLE }, (_, i) => (
                  <span key={i} className={i < pats ? 'heart on' : 'heart'}>{i < pats ? '💗' : '🤍'}</span>
                ))}
              </span>
              <span className="cuddle-hint small">
                {pats === 0 ? `Pet ${pet.name} ${PATS_PER_CUDDLE} times for a cuddle (+3 🪙)` : 'Keep petting!'}
              </span>
            </div>
          )}
          <p className="mood-msg">{pet.asleep ? sleepMessage(pet) : MESSAGE[pet.status](pet.name)}</p>
          {pet.sick && (
            medicine ? (
              <button className="btn btn-primary" disabled={busy} onClick={() => act(`/pets/${pet.id}/use`, { itemId: 'medicine' }, '💊')}>💊 Give Vet Medicine (×{medicine.qty})</button>
            ) : (
              <Link to="/shop#treats" className="btn btn-primary">💊 Get Vet Medicine in the shop</Link>
            )
          )}
          {!pet.asleep && (pet.status === 'tired' || pet.status === 'exhausted') && (
            <button className="btn btn-bed" onClick={toggleBed} disabled={busy}>🛏️ Put {pet.name} to bed</button>
          )}

        </div>

        <div className="detail-side">
          <div className="detail-tabs" style={{ '--i': TABS.findIndex((t) => t.id === tab) }} role="tablist" aria-label={`${pet.name}’s sections`} onKeyDown={onTabKey}>
            <span className="detail-tab-pill" aria-hidden="true" />
            {TABS.map((t) => (
              <button key={t.id} id={`tab-${t.id}`} role="tab" aria-selected={tab === t.id} aria-controls={`panel-${t.id}`}
                tabIndex={tab === t.id ? 0 : -1} className={`detail-tab ${tab === t.id ? 'is-active' : ''}`} onClick={() => setTab(t.id)}>
                <span aria-hidden="true">{t.emoji}</span> {t.label}
              </button>
            ))}
          </div>
          {tab === 'care' && (
            <div key={tab} className="tab-panel" role="tabpanel" id={`panel-care`} aria-labelledby={`tab-care`}>
              <div className="card care-card">
                <VitalsPanel pet={pet} />
                <div className="actions">
                  {ACTIONS.map((a) => (
                    <button key={a.id} className={`action action-${a.id}`} disabled={busy || (a.id === 'bath' && pet.asleep)}
                      title={a.id === 'bath' && pet.asleep ? `${pet.name} is sleeping` : undefined}
                      onClick={() => doAction(a)}>
                      <span className="action-icon"><VitalIcon stat={ACTION_ICON[a.id][0]} level={10} color={ACTION_ICON[a.id][1]} size={30} /></span>
                      <span className="action-label">{a.label}</span>
                      <span className="action-hint">{a.hint}</span>
                    </button>
                  ))}
                  <button className={`action ${pet.asleep ? 'action-wake' : 'action-nap'}`}
                    disabled={busy || (!pet.asleep && full)} onClick={toggleBed}
                    title={!pet.asleep && full ? `${pet.name} isn’t sleepy yet` : undefined}>
                    <span className="action-icon">{pet.asleep ? <SunIcon size={30} /> : <BedIcon size={30} />}</span>
                    <span className="action-label">{pet.asleep ? 'Wake up' : 'Bed'}</span>
                    <span className="action-hint">{pet.asleep ? 'Get up now' : full ? 'Not sleepy' : `+${hasBed ? 2 : 1} energy/hour`}</span>
                  </button>
                </div>
                <p className="muted small">Caring earns <strong>+2 🪙</strong>, cheering a sad pet up earns <strong>+5 🪙</strong>.</p>
              </div>
              <div className="card">
                <div className="row-between">
                  <h2>Time speed</h2>
                  <span className="muted small">1 game hour = {30 / pet.speed}s · next in {Math.max(1, Math.round(pet.nextTickInMs / 1000))}s</span>
                </div>
                <SpeedControl speed={pet.speed} onChange={(s) => act(`/pets/${pet.id}/speed`, { speed: s }, null, 'PATCH')} />
              </div>
            </div>
          )}
          {tab === 'play' && (
            <div key={tab} className="tab-panel" role="tabpanel" id={`panel-play`} aria-labelledby={`tab-play`}>
              <div className="card">
                <div className="row-between">
                  <h2>Play time</h2>
                  <Link to="/shop#toys" className="small-link">Get toys →</Link>
                </div>
                <div className="play-grid">
                  <div className="play-game">
                    <span className="play-game-art" aria-hidden="true">🍖🍪🦴</span>
                    <span className="bag-text">
                      <strong>Treat Catch</strong>
                      <span className="muted small">20 s mini-game · up to +12 🪙 · costs 2 energy</span>
                    </span>
                    <button className="btn btn-primary btn-small" onClick={() => setGameOpen(true)}
                      disabled={pet.asleep || pet.sick || pet.energy < 2 || gameWait > 0}
                      title={pet.asleep ? `${pet.name} is sleeping` : pet.sick ? `${pet.name} is sick` : pet.energy < 2 ? 'Needs 2 energy' : undefined}>
                      {gameWait > 0 ? `Rest ${gameWait}s` : 'Play'}
                    </button>
                  </div>
                  {pet.toys.length === 0 ? (
                    <p className="muted small">{pet.name} has no toys yet. A ball or a teddy from the <Link to="/shop#toys">shop</Link> lets you play together for coins.</p>
                  ) : (
                    <div className="toy-list">
                      {pet.toys.map((t) => {
                        const it = item(t);
                        return (
                          <button key={t} className={`toy-btn ${pet.activeToy === t ? 'is-active' : ''}`} disabled={busy || pet.asleep || pet.sick}
                            onClick={() => playToy(t)} title={`Play with the ${it?.name}`}>
                            <svg viewBox="-20 -22 40 40" width="40" height="40" aria-hidden="true"><Toy id={t} /></svg>
                            <span className="toy-name">{it?.name}</span>
                            <span className="toy-state">{playWait > 0 ? `+2 🪙 in ${playWait}s` : 'Play · +2 🪙'}</span>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>
              <div className="card">
                <div className="row-between">
                  <h2>Backpack</h2>
                  <Link to="/shop" className="small-link">Visit shop →</Link>
                </div>
                {consumables.length === 0 && wardrobe.length === 0 ? (
                  <p className="muted small">Empty for now. Spend your Paw Coins on treats and outfits in the shop.</p>
                ) : (
                  <div className="bag">
                    {consumables.map((i) => {
                      const it = item(i.itemId);
                      return (
                        <div key={i.itemId} className="bag-item">
                          <span className="bag-emoji">{it.emoji}</span>
                          <div className="bag-text"><strong>{it.name}</strong><span className="muted small">{it.description} · ×{i.qty}</span></div>
                          <button className="btn btn-small" disabled={busy} onClick={() => act(`/pets/${pet.id}/use`, { itemId: i.itemId }, it.emoji)}>Use</button>
                        </div>
                      );
                    })}
                    {wardrobe.map((i) => {
                      const it = item(i.itemId);
                      const worn = pet.accessories.includes(i.itemId);
                      return (
                        <div key={i.itemId} className="bag-item">
                          <span className="bag-emoji">{it.emoji}</span>
                          <div className="bag-text"><strong>{it.name}</strong><span className="muted small">{worn ? 'Wearing it' : 'Accessory'}</span></div>
                          <button className={`btn btn-small ${worn ? 'btn-ghost' : ''}`} disabled={busy}
                            onClick={() => act(`/pets/${pet.id}/equip`, { itemId: i.itemId, equipped: !worn }, worn ? null : '✨')}>
                            {worn ? 'Take off' : 'Wear'}
                          </button>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          )}
          {tab === 'home' && (
            <div key={tab} className="tab-panel" role="tabpanel" id={`panel-home`} aria-labelledby={`tab-home`}>
              <div className="card">
                <div className="row-between">
                  <h2>Places</h2>
                  <Link to="/shop#places" className="small-link">Get more places →</Link>
                </div>
                {/* Only places this pet owns. New ones are bought in the shop. */}
                <div className="places">
                  {Object.keys(SCENE_INFO).filter((sid) => pet.scenes.includes(sid)).map((sid) => {
                    const here = pet.scene === sid;
                    return (
                      <button key={sid} className={`place ${here ? 'is-here' : ''}`} disabled={busy || here}
                        onClick={() => act(`/pets/${pet.id}/scene`, { sceneId: sid }, SCENE_INFO[sid].emoji)}
                        title={here ? `${pet.name} lives here now` : `Move ${pet.name} to ${SCENE_INFO[sid].name}`}>
                        <span className="place-thumb scene-frame"><Scene id={sid} animate={false} /></span>
                        <span className="place-name">{SCENE_INFO[sid].name}</span>
                        <span className="place-state">{here ? '✓ Here now' : 'Move here'}</span>
                      </button>
                    );
                  })}
                </div>
                {pet.scenes.length === 1 && (
                  <p className="muted small places-empty">
                    {pet.name} only has the Cozy Room for now. Buy a meadow, beach and more for {pet.name} in the <Link to="/shop#places">shop</Link>.
                  </p>
                )}
              </div>
              {pet.upgrades.length > 0 && (
                <div className="card">
                  <h2>{pet.name}’s home</h2>
                  <div className="home-list">
                    {hasBowl && (
                      <label className={`home-item toggle ${pet.bowlOn ? 'is-on' : ''}`}>
                        <span className="bag-emoji">🥣</span>
                        <span className="bag-text">
                          <strong>Auto Water Bowl</strong>
                          <span className="muted small">{pet.bowlOn ? `On: ${pet.name} drinks by itself, +1 water every hour` : 'Off: water goes down as usual'}</span>
                        </span>
                        <input type="checkbox" checked={pet.bowlOn} disabled={busy}
                          onChange={(e) => act(`/pets/${pet.id}/bowl`, { on: e.target.checked }, e.target.checked ? '💧' : null)} />
                        <span className="toggle-track"><span className="toggle-thumb" /></span>
                      </label>
                    )}
                    {hasBed && (
                      <div className="home-item">
                        <span className="bag-emoji">🛏️</span>
                        <span className="bag-text">
                          <strong>Cozy Bed</strong>
                          <span className="muted small">Used whenever {pet.name} sleeps: +2 energy per hour</span>
                        </span>
                      </div>
                    )}
                  </div>
                </div>
              )}
              <div className="card">
                <div className="row-between">
                  <h2>Visitors</h2>
                  <span className="chip chip-soft" title="Hearts sent by visitors">💕 {pet.hearts}</span>
                </div>
                {shareUrl ? (
                  <>
                    <p className="muted small">Friends with this link can see {pet.name} and send hearts (no account needed). Each heart gives you +1 🪙 (up to 10 a day).</p>
                    <div className="share-row">
                      <input readOnly value={shareUrl} onFocus={(e) => e.target.select()} aria-label="Visit link" />
                      <button className="btn btn-primary btn-small" onClick={copyShare}>{copied ? 'Copied ✓' : 'Copy'}</button>
                    </div>
                    <div className="share-actions">
                      <a className="small-link" href={shareUrl} target="_blank" rel="noreferrer">Open visit page ↗</a>
                      <button className="link-btn" disabled={busy} onClick={() => act(`/pets/${pet.id}/share`, { on: false })}>Turn off link</button>
                    </div>
                  </>
                ) : (
                  <>
                    <p className="muted small">Let friends visit {pet.name} with a link. They can watch and send hearts, but not change anything.</p>
                    <button className="btn btn-ghost" disabled={busy} onClick={() => act(`/pets/${pet.id}/share`, { on: true }, '💌')}>Create a visit link</button>
                  </>
                )}
              </div>
              <button className="link-btn danger" onClick={remove}>Rehome {pet.name}</button>
            </div>
          )}
          {tab === 'diary' && (
            <div key={tab} className="tab-panel" role="tabpanel" id={`panel-diary`} aria-labelledby={`tab-diary`}>
              <div className="card">
                <div className="row-between">
                  <h2>{pet.name}’s day</h2>
                  <span className="muted small">last 48 game hours</span>
                </div>
                <HistoryChart pet={pet} />
              </div>
            </div>
          )}
        </div>
      </div>
      {gameOpen && <TreatCatch pet={pet} onClose={() => setGameOpen(false)} />}
    </section>
  );
}
