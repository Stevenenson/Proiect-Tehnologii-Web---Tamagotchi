import { useEffect, useState } from 'react';
import { useGame } from '../game.jsx';
import PetAvatar from '../components/PetAvatar.jsx';
import CoinPacks from '../components/CoinPacks.jsx';
import Scene from '../components/Scene.jsx';

const SECTIONS = [
  { type: 'accessory', id: 'accessories', short: 'Outfits', emoji: '🎀', title: 'Accessories', blurb: 'Buy once, dress up any of your pets.' },
  { type: 'scene', id: 'places', short: 'Places', emoji: '🏞️', title: 'Places', blurb: 'A new home for one pet. Switch between the places they own on their page.' },
  { type: 'consumable', id: 'treats', short: 'Treats', emoji: '🍪', title: 'Treats, care & medicine', blurb: 'Goes in your backpack. Use it from a pet’s page.' },
  { type: 'toy', id: 'toys', short: 'Toys', emoji: '🧸', title: 'Toys', blurb: 'For one pet. It sits next to them and you can play together for coins.' },
  { type: 'upgrade', id: 'upgrades', short: 'Upgrades', emoji: '🛏️', title: 'Home upgrades', blurb: 'Permanent perks for one pet.' },
];

function ShopCard({ item, previewPet }) {
  const { user, pets, inventory, catalog, run, toast } = useGame();
  const [petId, setPetId] = useState('');
  const [busy, setBusy] = useState(false);
  const owned = inventory.find((i) => i.itemId === item.id);
  const perPet = item.type === 'upgrade' || item.type === 'scene' || item.type === 'toy';
  const eligible = item.type === 'upgrade' ? pets.filter((p) => !p.upgrades.includes(item.id))
    : item.type === 'toy' ? pets.filter((p) => !p.toys.includes(item.id))
    : item.type === 'scene' ? pets.filter((p) => !p.scenes.includes(item.id)) : [];
  const target = petId || (eligible.some((p) => p.id === previewPet?.id) ? previewPet.id : eligible[0]?.id) || '';
  const ownedAccessory = item.type === 'accessory' && owned;
  const cantAfford = user.coins < item.price;
  const noPet = perPet && !target;
  const slotOf = (id) => catalog.find((c) => c.id === id)?.slot;
  const wearing = !!previewPet?.accessories.includes(item.id);

  const wear = (on) => run(`/pets/${previewPet.id}/equip`, { itemId: item.id, equipped: on });

  const buy = async () => {
    setBusy(true);
    const res = await run('/shop/buy', { itemId: item.id, petId: perPet ? target : undefined });
    // Accessories go straight onto the pet you're previewing, no extra steps.
    if (res && item.type === 'accessory' && previewPet) {
      await wear(true);
      toast(`${previewPet.name} is wearing the ${item.name} ${item.emoji}`, 'good');
    } else if (res) {
      toast(`Bought ${item.name} ${item.emoji}`, 'good');
    }
    setBusy(false);
  };

  const toggleWear = async () => {
    setBusy(true);
    await wear(!wearing);
    setBusy(false);
  };

  // Preview the item on your own pet.
  const species = previewPet?.species || 'cat';
  let preview;
  if (item.type === 'accessory') {
    const others = (previewPet?.accessories || []).filter((a) => slotOf(a) !== item.slot);
    preview = <PetAvatar species={species} mood="happy" accessories={[...others, item.id]} size={110} animate={false} />;
  } else if (item.id === 'cozy_bed') {
    const bedPet = pets.find((p) => p.id === target) || previewPet;
    preview = <PetAvatar species={bedPet?.species || 'cat'} asleep bed="cozy" accessories={bedPet?.accessories || []} size={110} animate={false} />;
  } else if (item.type === 'scene') {
    const scenePet = pets.find((p) => p.id === target) || previewPet;
    preview = (
      <span className="shop-scene scene-frame">
        <Scene id={item.id} />
        <PetAvatar species={scenePet?.species || 'cat'} accessories={scenePet?.accessories || []} size={92} animate={false} />
      </span>
    );
  } else if (item.type === 'toy') {
    const toyPet = pets.find((p) => p.id === target) || previewPet;
    preview = <PetAvatar species={toyPet?.species || 'cat'} mood="joy" stage={toyPet?.stage.id} accessories={toyPet?.accessories || []} toy={item.id} size={110} animate={false} />;
  } else if (item.id === 'auto_bowl') {
    const bowlPet = pets.find((p) => p.id === target) || previewPet;
    preview = <PetAvatar species={bowlPet?.species || 'cat'} accessories={bowlPet?.accessories || []} bowl="on" size={110} />;
  } else {
    preview = <span className="shop-emoji">{item.emoji}</span>;
  }

  return (
    <div className={`card shop-card ${ownedAccessory ? 'is-owned' : ''}`}>
      <div className="shop-preview">{preview}</div>
      <h3>{item.name}</h3>
      <p className="muted small">{item.description}</p>
      {item.type === 'consumable' && owned && <p className="small">In backpack: ×{owned.qty}</p>}
      {perPet && eligible.length > 0 && (
        <select value={target} onChange={(e) => setPetId(e.target.value)} aria-label="Choose a pet">
          {eligible.map((p) => <option key={p.id} value={p.id}>For {p.name}</option>)}
        </select>
      )}
      {perPet && pets.length > 0 && eligible.length === 0 && <p className="small">All your pets have one!</p>}
      {ownedAccessory ? (
        previewPet ? (
          <button className={`btn btn-block ${wearing ? 'btn-ghost' : 'btn-primary'}`} disabled={busy} onClick={toggleWear}>
            {wearing ? `Take off ${previewPet.name}` : `Put on ${previewPet.name}`}
          </button>
        ) : <button className="btn btn-block" disabled>Owned ✓</button>
      ) : (
        <button className="btn btn-primary btn-block" disabled={busy || cantAfford || noPet} onClick={buy}>
          <>Buy · {item.price} 🪙</>
        </button>
      )}
      {!ownedAccessory && cantAfford && <p className="muted small need-more">Need {item.price - user.coins} more 🪙</p>}
    </div>
  );
}

export default function Shop() {
  const { user, catalog, pets } = useGame();
  const [previewId, setPreviewId] = useState(null);
  const previewPet = pets.find((p) => p.id === previewId) || pets[0] || null;

  // Arriving from a pet's "Get more places / toys / medicine" link.
  useEffect(() => {
    const hash = window.location.hash.slice(1);
    if (SECTIONS.some((s) => s.id === hash) && catalog.length) {
      document.getElementById(hash)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, [catalog.length]);
  return (
    <section>
      <div className="page-head">
        <div>
          <h1>Pet shop</h1>
          <p className="muted">You have <strong>{user.coins.toLocaleString("en-US")} Paw Coins</strong>. Earn more by caring for your pets, letting them grow up (+10 per day of age) and logging in every day (+20).</p>
        </div>
      </div>
      <nav className="shop-jump" aria-label="Shop sections">
        {SECTIONS.map((s) => <a key={s.id} href={`#${s.id}`}><span aria-hidden="true">{s.emoji}</span> {s.short}</a>)}
      </nav>
      <CoinPacks />
      {SECTIONS.map((s) => (
        <div key={s.type} className="shop-section" id={s.id}>
          <h2>{s.title}</h2>
          <p className="muted small">{s.blurb}</p>
          {s.type === 'accessory' && pets.length > 1 && (
            <div className="try-on" role="radiogroup" aria-label="Preview accessories on">
              <span className="small muted">Try on:</span>
              {pets.map((p) => (
                <button key={p.id} role="radio" aria-checked={p.id === previewPet.id}
                  className={`try-on-pet ${p.id === previewPet.id ? 'is-active' : ''}`} onClick={() => setPreviewId(p.id)}>
                  <PetAvatar species={p.species} mood="happy" accessories={p.accessories} size={28} animate={false} />
                  {p.name}
                </button>
              ))}
            </div>
          )}
          <div className="shop-grid">
            {catalog.filter((i) => i.type === s.type).map((i) => <ShopCard key={i.id} item={i} previewPet={previewPet} />)}
          </div>
        </div>
      ))}
    </section>
  );
}
