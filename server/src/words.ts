import {
  DifficultyKey,
  VoteCategoryChoice,
  WordCategory,
  WordDifficulty,
  WordOption,
} from './types';

export const WORD_CATEGORIES: WordCategory[] = [
  'Gaming & Esports',
  'Memes & Brainrot',
  'Social Media',
  'Desi Gen Z',
  'College & Hostel',
  'Anime & OTT',
  'Dating & Red Flags',
  'Tech & AI',
  'Cravings & Street Food',
  'Drip & Vibes',
];

export const VOTE_CATEGORY_CHOICES: VoteCategoryChoice[] = [
  ...WORD_CATEGORIES,
  'Random Mix',
];

export const DIFFICULTY_POINTS: Record<WordDifficulty, number> = {
  Easy: 100,
  Medium: 200,
  Hard: 350,
};

export const DIFFICULTY_KEY_TO_LABEL: Record<DifficultyKey, WordDifficulty> = {
  easy: 'Easy',
  medium: 'Medium',
  hard: 'Hard',
};

export interface CategoryBuckets {
  easy: string[];
  medium: string[];
  hard: string[];
}

// STRICT RULE: Every entry below is a concrete physical object, character, food, place, or visual scene
// aligned strictly with its category and drawable in 20-60 seconds.
export const CATEGORIZED_WORDS: Record<WordCategory, CategoryBuckets> = {
  'Gaming & Esports': {
    easy: [
      'controller', 'headset', 'joystick', 'trophy', 'sword',
      'shield', 'bomb', 'dice', 'health potion', 'gold coin', 'crown', 'treasure chest',
      'keycap', 'bow and arrow', 'grenade', 'helmet', 'compass', 'axe',
      'pixel heart', 'magic staff', 'target', 'medkit', 'game cartridge', 'mana potion',
      'respawn flag', 'xp bar',
    ],
    medium: [
      'vr headset', 'gaming chair', 'arcade machine', 'pokeball', 'creeper',
      'sniper rifle', 'loot crate', 'nintendo switch', 'rgb keyboard', 'gaming mouse',
      'crossbow', 'landmine', 'armor vest', 'supply drop', 'racing wheel',
      'dragon egg', 'anvil', 'pickaxe', 'portal gate', 'rocket launcher',
      'handheld console', 'battle bus', 'boss bar', 'warp pipe',
      'power star', 'aim scope',
    ],
    hard: [
      'graphics card', 'ender dragon', 'dual monitor setup', 'claw machine',
      'dance pad', 'flight stick', 'esports stage', 'pinball machine',
      'racing simulator', 'laser turret', 'mech suit', 'dungeon gate',
      'boss arena', 'floating island', 'cyberpunk bike', 'castle siege',
      'space cruiser', 'medieval catapult', 'treasure map', 'pirate galleon',
      'final boss', 'skill tree', 'speedrun timer', 'lava moat',
      'loot goblin', 'lan party',
    ],
  },
  'Memes & Brainrot': {
    easy: [
      'clown', 'skull', 'stonks arrow', 'doge', 'pepe frog', 'troll face',
      'dumpster fire', 'toilet', 'banana peel', 'alien', 'rubber duck',
      'trash can', 'brain', 'brick', 'sponge', 'cheese wedge', 'cactus',
      'pickle', 'sock', 'raccoon', 'pigeon', 'potato', 'megaphone',
      'clown wig', 'chad chin', 'side eye',
    ],
    medium: [
      'this is fine dog', 'gigachad', 'nyan cat', 'uno reverse card',
      'shrek', 'rickroll mic', 'crying cat', 'rubber chicken',
      'grim reaper', 'spongebob', 'patrick star', 'pikachu face',
      'cheems dog', 'keyboard cat', 'grumpy cat', 'dabbing stickman',
      'flying monkey', 'goose with knife', 'banana cat', 'frog on unicycle',
      'shark with shoes', 'cat in box', 'gnome', 'skeleton trumpet',
      'tinfoil hat', 'touch grass',
    ],
    hard: [
      'distracted boyfriend', 'woman yelling at cat', 'spiderman pointing',
      'coffin dance', 'bernie mittens', 'drake pointing', 'stonks man',
      'two buttons meme', 'expanding brain', 'doge with bat', 'buff doge',
      'cat at dinner table', 'burning house girl', 'pepe silvia board',
      'astronauts on moon', 'crying wojak mask', 'skeleton on bench',
      'clown putting makeup', 'horse on balcony', 'goose chasing boy',
      'cat wearing sunglasses', 'dog in burning room', 'frog sipping tea',
      'raccoon cotton candy', 'man looking at butterfly', 'shrek swamp',
    ],
  },
  'Social Media': {
    easy: [
      'selfie', 'hashtag', 'like button', 'podcast mic', 'camera',
      'play button', 'bell icon', 'selfie stick', 'smartphone', 'tripod',
      'megaphone', 'headphones', 'speech bubble', 'subscribe button',
      'share arrow', 'bookmark', 'emoji face', 'profile pic',
      'story circle', 'live badge', 'comment box', 'photo frame',
      'webcam', 'dm envelope', 'wifi icon', 'thumbs up',
    ],
    medium: [
      'ring light', 'trending', 'influencer', 'unboxing',
      'blue checkmark', 'filter crown', 'drone', 'silver plaque', 'gold plaque',
      'vlog camera', 'pop filter', 'mixer board', 'studio chair',
      'polaroid photo', 'neon sign', 'phone stand', 'flash bulb',
      'fan mail', 'meme page', 'reaction face', 'dance trend',
      'photo dump', 'thread post', 'podcast desk', 'follow request',
      'viral video',
    ],
    hard: [
      'algorithm', 'clickbait', 'cancel culture', 'green screen',
      'streaming setup', 'paparazzi camera', 'billboard', 'boom mic',
      'clapperboard', 'red carpet', 'teleprompter', 'soundproof booth',
      'news desk', 'camera crane', 'recording studio', 'vanity mirror',
      'photo studio', 'magazine cover', 'press conference', 'stage spotlight',
      'street poster wall', 'sponsored post', 'copyright strike', 'shadowban',
      'comment war', 'livestream',
    ],
  },
  'Desi Gen Z': {
    easy: [
      'chai glass', 'auto rickshaw', 'samosa', 'chappal', 'cricket bat',
      'tiffin box', 'pressure cooker', 'ceiling fan', 'cricket stumps',
      'diya', 'kite', 'dhol', 'bucket', 'lota', 'belan', 'jhumka',
      'bangle', 'coconut', 'lantern', 'rangoli', 'kurta',
      'hand fan', 'broom', 'clay pot', 'gulab jamun', 'matka pot',
    ],
    medium: [
      'biryani handi', 'paan', 'scooty', 'water tank', 'mosquito racket',
      'train window', 'kite charkhi', 'kulhad cup', 'steel thali',
      'nimbu mirchi', 'desert cooler', 'charpai', 'plastic stool', 'tabla',
      'harmonium', 'saree', 'turban', 'sherwani', 'tandoor', 'tawa',
      'mortar pestle', 'brass bell', 'flower garland', 'firecracker',
      'chai kettle', 'paan shop',
    ],
    hard: [
      'chai tapri', 'street food cart', 'local train crowd', 'baraat horse',
      'auto meter', 'handpump', 'dhaba charpai', 'temple stairs',
      'ganesha idol', 'cricket stadium', 'wedding mandap', 'vegetable market',
      'banyan tree', 'water buffalo', 'tractor trolley', 'bullock cart',
      'camel cart', 'palace gate', 'spice market', 'cycle rickshaw',
      'street cobbler', 'potter wheel', 'ferry boat', 'monsoon umbrella',
      'flower vendor', 'rooftop kite',
    ],
  },
  'College & Hostel': {
    easy: [
      'backpack', 'laptop', 'id card', 'alarm clock', 'bunk bed',
      'coffee mug', 'notebook', 'calculator', 'earphones', 'whiteboard',
      'pen', 'pencil', 'ruler', 'eraser', 'stapler', 'desk lamp', 'pillow',
      'water bottle', 'sandals', 'study chair', 'folder', 'sticky note',
      'scissors', 'highlighter', 'textbook', 'lunchbox',
    ],
    medium: [
      'electric kettle', 'maggi bowl', 'extension board', 'projector',
      'canteen table', 'graduation cap', 'lab coat', 'bicycle', 'locker',
      'bookshelf', 'microscope', 'test tube', 'clipboard', 'globe',
      'thermos flask', 'lunch tray', 'study table', 'bean bag',
      'toaster', 'clothes iron', 'bedsheet', 'dustbin', 'notice board',
      'college bus', 'hall ticket', 'backbench',
    ],
    hard: [
      'mess food plate', 'hostel balcony', 'last benchers', 'exam hall desk',
      'laundry bucket', 'cycle stand', 'library shelf', 'chemistry lab',
      'lecture hall', 'auditorium stage', 'campus gate', 'trophy cabinet',
      'ping pong table', 'vending machine', 'dormitory room', 'computer lab',
      'art easel', 'bulletin board', 'college canteen', 'diploma scroll',
      'group project', 'all nighter', 'viva exam', 'proxy attendance',
      'hostel warden', 'convocation',
    ],
  },
  'Anime & OTT': {
    easy: [
      'lightsaber', 'ninja headband', 'dragon ball', 'mjolnir hammer',
      'spider web', 'wizard hat', 'magic wand', 'bat signal', 'katana',
      'hero mask', 'shuriken', 'superhero cape', 'pirate hat', 'straw hat',
      'scroll', 'dragon', 'nine tails', 'eye patch', 'infinity stone',
      'red pill', 'clapper', 'gold crown', 'spell wand', 'magic ring',
      'demon horn', 'mech helmet',
    ],
    medium: [
      'iron man helmet', 'infinity gauntlet', 'death note', 'titan wall',
      'sorting hat', 'popcorn bucket', '3d glasses', 'kunai knife',
      'demon mask', 'flying broomstick', 'pirate flag', 'spell book',
      'crystal ball', 'laser blaster', 'hoverboard', 'jetpack',
      'samurai helmet', 'anime eyes', 'magic carpet', 'glass slipper',
      'batman mask', 'captain shield', 'poke flute', 'summoning scroll',
      'spirit orb', 'wanted poster',
    ],
    hard: [
      'millennium falcon', 'spirited away train', 'gundam mech',
      'throne of swords', 'delorean time car', 'batmobile', 'hogwarts castle',
      'pirate ship', 'death star', 'colossal titan', 'dragon radar',
      'cyberpunk skyline', 'ninja village', 'dojo arena', 'floating castle',
      'haunted mansion', 'spaceship bridge', 'ice palace', 'volcano lair',
      'wizard tower', 'jurassic gate', 'giant mech', 'time portal',
      'hidden temple', 'bounty poster', 'multiverse portal',
    ],
  },
  'Dating & Red Flags': {
    easy: [
      'red flag', 'love letter', 'rose', 'cupid', 'broken heart',
      'diamond ring', 'kiss mark', 'teddy bear', 'candle', 'chocolate box',
      'bouquet', 'heart balloon', 'perfume', 'lipstick', 'park bench',
      'couple umbrella', 'heart lock', 'love note', 'heart eyes',
      'engagement ring', 'rose stem', 'matchbox', 'champagne glass',
      'pink heart', 'gift ribbon', 'cupid bow',
    ],
    medium: [
      'ghosting', 'blind date', 'heartbreak', 'first kiss',
      'candlelight dinner', 'ferris wheel', 'movie tickets', 'heart locket',
      'picnic date', 'love potion', 'swipe right', 'swipe left',
      'speed dating', 'double date', 'long distance', 'left on read',
      'green flag', 'swan boat', 'love lock bridge', 'stargazing',
      'slow dance', 'couple selfie', 'holding hands', 'rose petals',
      'wine bottle', 'dinner table',
    ],
    hard: [
      'love bombing', 'friend zone', 'catfishing', 'soulmate',
      'heart shaped pizza', 'photo booth strip', 'drive in theater',
      'airport goodbye', 'rooftop dinner', 'beach bonfire', 'wedding cake',
      'hot air balloon', 'third wheel', 'situationship', 'mixed signals',
      'couple costume', 'secret admirer', 'wedding proposal', 'promposal',
      'jealous stare', 'blocking an ex', 'breakup ice cream',
      'awkward silence', 'bicycle for two', 'sunset dock', 'moonlight walk',
    ],
  },
  'Tech & AI': {
    easy: [
      'robot', 'rocket', 'usb drive', 'battery', 'wifi router',
      'smartwatch', 'hard drive', 'power bank', 'mousepad', 'power plug',
      'ai chip', 'lightbulb', 'wire cable', 'magnet', 'gear', 'monitor',
      'antenna', 'tablet', 'floppy disk', 'sim card', 'circuit',
      'solar cell', 'robot head', 'cpu fan', 'bluetooth icon', 'qr code',
    ],
    medium: [
      '3d printer', 'server rack', 'satellite', 'electric car',
      'solar panel', 'fingerprint scanner', 'mechanical keyboard',
      'microchip', 'vr goggles', 'charging dock', 'extension cord',
      'motherboard', 'laptop stand', 'laser printer', 'barcode scanner',
      'robot dog', 'radar dish', 'telescope', 'oscilloscope',
      'smart speaker', 'cyber glove', 'face scan', 'voice assistant',
      'smart glasses', 'electric bike', 'cloud server',
    ],
    hard: [
      'mars rover', 'robotic arm', 'data center', 'foldable phone',
      'space station', 'circuit board', 'wind turbine', 'satellite dish',
      'rocket launchpad', 'self driving car', 'delivery drone',
      'humanoid robot', 'mission control', 'radar tower', 'solar farm',
      'tesla coil', 'hologram table', 'moon lander', 'cybernetic hand',
      'space shuttle', 'neural network', 'ai brain', 'drone swarm',
      'smart home', 'bionic eye', 'laser grid',
    ],
  },
  'Cravings & Street Food': {
    easy: [
      'pizza', 'burger', 'momos', 'ice cream', 'donut', 'french fries',
      'taco', 'sushi', 'boba tea', 'waffle', 'hot dog', 'cupcake', 'cookie',
      'popcorn', 'pretzel', 'sandwich', 'cake slice', 'pancake', 'corn cob',
      'cheese slice', 'pie', 'kulfi', 'brownie', 'cheeseburger',
      'garlic bread', 'nachos',
    ],
    medium: [
      'pani puri', 'shawarma', 'ramen bowl', 'croissant', 'cold coffee',
      'churros', 'loaded fries', 'vada pav', 'samosa plate', 'masala dosa',
      'idli sambar', 'spring roll', 'milkshake', 'falooda', 'pav bhaji',
      'pasta bowl', 'burrito', 'onion rings', 'cheese toast',
      'club sandwich', 'bagel', 'cinnamon roll', 'chole bhature',
      'paneer tikka', 'chilli potato', 'waffle cone',
    ],
    hard: [
      'chocolate fountain', 'sushi platter', 'sizzler plate',
      'ice cream sundae', 'food truck', 'tandoori platter', 'pizza oven',
      'burger tower', 'noodle cart', 'street chaat stall', 'donut box',
      'barbecue grill', 'dimsum steamer', 'taco stand', 'bakery display',
      'espresso machine', 'fondue pot', 'bento box', 'ramen shop',
      'ice cream truck', 'pancake stack', 'dessert buffet', 'shawarma spit',
      'panini press', 'chaat counter', 'waffle maker',
    ],
  },
  'Drip & Vibes': {
    easy: [
      'sneakers', 'hoodie', 'sunglasses', 'baseball cap', 'wristwatch',
      'gold chain', 'tote bag', 'beanie', 'jacket', 'ripped jeans',
      'boots', 'signet ring', 'earrings', 'bracelet', 'leather belt',
      'scarf', 'bucket hat', 'necktie', 'lip gloss', 'perfume bottle',
      'shoelace', 'wallet', 'crop top', 'oversized tee', 'socks', 'hair clip',
    ],
    medium: [
      'jordan high tops', 'cargo pants', 'varsity jacket', 'vinyl record',
      'lava lamp', 'polaroid camera', 'denim jacket', 'leather boots',
      'boombox', 'disco ball', 'duffel bag', 'fanny pack', 'crocs',
      'roller skates', 'sun visor', 'trench coat', 'diamond grillz',
      'puffer jacket', 'tracksuit', 'silk bandana', 'platform shoes',
      'sunglasses case', 'leather wallet', 'skate shoes', 'fedora hat',
      'knit sweater',
    ],
    hard: [
      'sneaker wall', 'neon mirror', 'thrift store rack', 'walk in closet',
      'shoe box tower', 'fashion runway', 'barber chair', 'tattoo parlor',
      'jewelry display', 'dressing mirror', 'hat stand', 'sunglasses display',
      'graffiti wall', 'boutique window', 'mannequin', 'makeup vanity',
      'tailor mannequin', 'clothing rack', 'sneaker box', 'vintage jukebox',
      'red carpet look', 'streetwear kiosk', 'wardrobe mirror',
      'sewing machine', 'fashion sketch', 'designer handbag',
    ],
  },
};

export function pickNextCategory(
  lastCategory: WordCategory | null
): WordCategory {
  const candidates = WORD_CATEGORIES.filter((c) => c !== lastCategory);
  return candidates[Math.floor(Math.random() * candidates.length)];
}

export function getAllWordsInCategory(category: WordCategory): string[] {
  const b = CATEGORIZED_WORDS[category];
  return [...b.easy, ...b.medium, ...b.hard];
}

export function getAllWordsFlat(): string[] {
  return WORD_CATEGORIES.flatMap((c) => getAllWordsInCategory(c));
}

export function getWordDifficulty(word: string): WordDifficulty {
  const clean = word.trim().toLowerCase();
  for (const cat of WORD_CATEGORIES) {
    const b = CATEGORIZED_WORDS[cat];
    if (b.easy.includes(clean)) return 'Easy';
    if (b.medium.includes(clean)) return 'Medium';
    if (b.hard.includes(clean)) return 'Hard';
  }
  return 'Medium';
}

export function getWordBasePoints(word: string): number {
  return DIFFICULTY_POINTS[getWordDifficulty(word)];
}

function pickUniqueWord(
  pool: string[],
  usedWords: Set<string>,
  alreadyPicked: Set<string>
): string {
  const unused = pool.filter((w) => {
    const lower = w.toLowerCase();
    return !usedWords.has(lower) && !alreadyPicked.has(lower);
  });
  if (unused.length > 0) {
    return unused[Math.floor(Math.random() * unused.length)];
  }
  const notPicked = pool.filter((w) => !alreadyPicked.has(w.toLowerCase()));
  if (notPicked.length > 0) {
    return notPicked[Math.floor(Math.random() * notPicked.length)];
  }
  return pool[Math.floor(Math.random() * pool.length)];
}

/**
 * Selects 3 words matching allowedDifficulties from matchCategory
 * (or across all 10 categories when matchCategory === 'Random Mix').
 */
export function pickFilteredWordOptions(
  matchCategory: VoteCategoryChoice,
  allowedDifficulties: DifficultyKey[],
  usedWords: Set<string>,
  preferredEasyPool?: string[]
): WordOption[] {
  const canonicalOrder: DifficultyKey[] = ['easy', 'medium', 'hard'];
  const normalizedDiffs = canonicalOrder.filter((d) =>
    allowedDifficulties.includes(d)
  );
  const validDiffs: DifficultyKey[] =
    normalizedDiffs.length > 0 ? normalizedDiffs : canonicalOrder;

  let slotDiffs: DifficultyKey[];
  if (validDiffs.length >= 3) {
    // Always deal a balanced trio (1 Easy + 1 Medium + 1 Hard)
    slotDiffs = ['easy', 'medium', 'hard'];
  } else if (validDiffs.length === 2) {
    // Both enabled tiers + bias the 3rd slot to the easier tier so Hard never doubles up
    slotDiffs = [validDiffs[0], validDiffs[1], validDiffs[0]];
  } else {
    slotDiffs = [validDiffs[0], validDiffs[0], validDiffs[0]];
  }

  const alreadyPicked = new Set<string>();
  const preferredSet = preferredEasyPool
    ? new Set(preferredEasyPool.map((w) => w.toLowerCase()))
    : null;

  return slotDiffs.map((diffKey) => {
    const category: WordCategory =
      matchCategory === 'Random Mix'
        ? WORD_CATEGORIES[Math.floor(Math.random() * WORD_CATEGORIES.length)]
        : matchCategory;

    const bucket = CATEGORIZED_WORDS[category][diffKey];
    let word: string;

    if (diffKey === 'easy' && preferredSet) {
      const botFriendly = bucket.filter((w) =>
        preferredSet.has(w.toLowerCase())
      );
      if (botFriendly.length > 0) {
        word = pickUniqueWord(botFriendly, usedWords, alreadyPicked);
      } else {
        word = pickUniqueWord(bucket, usedWords, alreadyPicked);
      }
    } else {
      word = pickUniqueWord(bucket, usedWords, alreadyPicked);
    }

    alreadyPicked.add(word.toLowerCase());
    const diffLabel = DIFFICULTY_KEY_TO_LABEL[diffKey];

    return {
      word,
      difficulty: diffLabel,
      points: DIFFICULTY_POINTS[diffLabel],
      category,
    };
  });
}

export function buildMaskedWord(
  secretWord: string,
  revealedIndices: Set<number>
): string {
  return Array.from(secretWord)
    .map((ch, idx) => {
      if (ch === ' ') return ' ';
      if (revealedIndices.has(idx)) return ch.toUpperCase();
      return '_';
    })
    .join(' ');
}

export function revealOneHintIndex(
  secretWord: string,
  revealedIndices: Set<number>
): number | null {
  const unrevealed: number[] = [];
  for (let i = 0; i < secretWord.length; i++) {
    if (secretWord[i] !== ' ' && !revealedIndices.has(i)) {
      unrevealed.push(i);
    }
  }
  if (unrevealed.length <= 1) return null;
  const chosen = unrevealed[Math.floor(Math.random() * unrevealed.length)];
  revealedIndices.add(chosen);
  return chosen;
}

export function levenshteinDistance(aRaw: string, bRaw: string): number {
  const a = aRaw.trim().toLowerCase();
  const b = bRaw.trim().toLowerCase();
  const m = a.length;
  const n = b.length;

  if (m === 0) return n;
  if (n === 0) return m;

  const prev = new Array<number>(n + 1);
  const curr = new Array<number>(n + 1);

  for (let j = 0; j <= n; j++) prev[j] = j;

  for (let i = 1; i <= m; i++) {
    curr[0] = i;
    for (let j = 1; j <= n; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      curr[j] = Math.min(
        prev[j] + 1,
        curr[j - 1] + 1,
        prev[j - 1] + cost
      );
    }
    for (let j = 0; j <= n; j++) prev[j] = curr[j];
  }

  return prev[n];
}
