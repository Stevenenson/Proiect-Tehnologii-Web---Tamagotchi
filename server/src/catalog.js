export const SPECIES = ['cat', 'dog', 'bunny', 'hamster', 'panda'];
export const FREE_SCENE = 'home';

/** Everything the shop sells. Single source of truth for server and client. */
export const CATALOG = [
  // Accessories: bought once, worn by any of your pets (one per slot)
  { id: 'party_hat', type: 'accessory', slot: 'head', price: 30, emoji: '🎉', name: 'Party Hat', description: 'Every day is a party.' },
  { id: 'pink_bow', type: 'accessory', slot: 'head', price: 40, emoji: '🎀', name: 'Pink Bow', description: 'A sweet little bow.' },
  { id: 'flower_crown', type: 'accessory', slot: 'head', price: 70, emoji: '🌸', name: 'Flower Crown', description: 'Fresh from the meadow.' },
  { id: 'crown', type: 'accessory', slot: 'head', price: 120, emoji: '👑', name: 'Royal Crown', description: 'For the ruler of the house.' },
  { id: 'sunglasses', type: 'accessory', slot: 'face', price: 60, emoji: '😎', name: 'Sunglasses', description: 'Too cool for the cat flap.' },
  { id: 'scarf', type: 'accessory', slot: 'neck', price: 50, emoji: '🧣', name: 'Cozy Scarf', description: 'Warm and snuggly.' },
  { id: 'beanie', type: 'accessory', slot: 'head', price: 45, emoji: '🧢', name: 'Knit Beanie', description: 'With a fluffy pom-pom.' },
  { id: 'headphones', type: 'accessory', slot: 'head', price: 80, emoji: '🎧', name: 'Headphones', description: 'Purr-fect beats.' },
  { id: 'heart_glasses', type: 'accessory', slot: 'face', price: 55, emoji: '💕', name: 'Heart Glasses', description: 'Seeing everything with love.' },
  { id: 'monocle', type: 'accessory', slot: 'face', price: 35, emoji: '🧐', name: 'Fancy Monocle', description: 'Quite distinguished.' },
  { id: 'bow_tie', type: 'accessory', slot: 'neck', price: 35, emoji: '🎀', name: 'Bow Tie', description: 'Dressed for the gala.' },
  { id: 'bandana', type: 'accessory', slot: 'neck', price: 40, emoji: '🩵', name: 'Bandana', description: 'Ready for adventure.' },
  { id: 'fairy_wings', type: 'accessory', slot: 'back', price: 110, emoji: '🧚', name: 'Fairy Wings', description: 'Sparkly and light as air.' },
  { id: 'cape', type: 'accessory', slot: 'back', price: 90, emoji: '🦸', name: 'Superhero Cape', description: 'Saving the day, one nap at a time.' },

  // Places: bought for one pet, who can then live there (Cozy Room is free for everyone)
  { id: 'meadow', type: 'scene', price: 60, emoji: '🌼', name: 'Sunny Meadow', description: 'Flowers, hills and fluffy clouds.' },
  { id: 'beach', type: 'scene', price: 80, emoji: '🏖️', name: 'Beach Day', description: 'Sand between the paws.' },
  { id: 'snow', type: 'scene', price: 80, emoji: '❄️', name: 'Snowy Hills', description: 'Soft snow that keeps falling.' },
  { id: 'night', type: 'scene', price: 100, emoji: '🌙', name: 'Starry Night', description: 'Twinkling stars and a big moon.' },
  { id: 'candy', type: 'scene', price: 120, emoji: '🍭', name: 'Candy Land', description: 'Lollipops and cotton-candy clouds.' },

  // Consumables: stack in your backpack, use on any pet
  { id: 'treat', type: 'consumable', price: 15, emoji: '🍪', name: 'Gourmet Treat', description: '+6 food', effect: { food: 6 } },
  { id: 'spring_water', type: 'consumable', price: 12, emoji: '🥤', name: 'Fresh Spring Water', description: '+6 water', effect: { water: 6 } },
  { id: 'energy_snack', type: 'consumable', price: 15, emoji: '🥕', name: 'Energy Snack', description: '+4 energy', effect: { energy: 4 } },
  { id: 'medicine', type: 'consumable', price: 30, emoji: '💊', name: 'Vet Medicine', description: 'Makes a sick pet healthy again', effect: { cure: 1 } },
  { id: 'bubble_soap', type: 'consumable', price: 10, emoji: '🧼', name: 'Bubble Soap', description: '+5 hygiene, smells like flowers', effect: { hygiene: 5 } },
  { id: 'sleep_points', type: 'consumable', price: 25, emoji: '💤', name: 'Sleep Points', description: 'A perfect nap: energy to 10/10', effect: { energy: 10 } },

  // Toys: bought for one pet, shown next to it, and you can play with them for coins
  { id: 'ball', type: 'toy', price: 40, emoji: '⚽', name: 'Bouncy Ball', description: 'Play together: +2 🪙 every 45 s.' },
  { id: 'yarn', type: 'toy', price: 35, emoji: '🧶', name: 'Ball of Yarn', description: 'Endless tangling fun. +2 🪙 per play.' },
  { id: 'plush', type: 'toy', price: 55, emoji: '🧸', name: 'Teddy Plush', description: 'A cuddly best friend. +2 🪙 per play.' },
  { id: 'duck', type: 'toy', price: 30, emoji: '🦆', name: 'Rubber Duck', description: 'Squeak! Great after a bath. +2 🪙 per play.' },

  // Upgrades: permanent, bought for one specific pet
  { id: 'cozy_bed', type: 'upgrade', price: 80, emoji: '🛏️', name: 'Cozy Bed', description: 'A fluffy quilted bed. Sleeps restore energy twice as fast.' },
  { id: 'auto_bowl', type: 'upgrade', price: 100, emoji: '🥣', name: 'Auto Water Bowl', description: 'Your pet drinks by itself: +1 water every game hour. Switch it on or off any time.' },
];

const byId = new Map(CATALOG.map((item) => [item.id, item]));
export const getItem = (id) => byId.get(id);
