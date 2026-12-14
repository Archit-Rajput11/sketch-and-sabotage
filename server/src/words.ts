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

// STRICT RULE: Every entry below is a concrete physical object, character, food, place, or visual scene.
export const CATEGORIZED_WORDS: Record<WordCategory, CategoryBuckets> = {
  'Gaming & Esports': {
    easy: [
      'controller', 'headset', 'mouse', 'joystick', 'trophy', 'sword',
      'shield', 'bomb', 'dice', 'health potion', 'coin', 'crown', 'treasure chest',
      'keycap', 'bow', 'arrow', 'grenade', 'helmet', 'compass', 'torch',
      'axe', 'pixel heart', 'magic staff', 'target', 'medkit', 'backpack',
    ],
    medium: [
      'vr headset', 'gaming chair', 'arcade machine', 'pokeball', 'creeper',
      'sniper rifle', 'loot crate', 'nintendo switch', 'keyboard', 'shotgun',
      'crossbow', 'landmine', 'mana bottle', 'armor vest', 'parachute',
      'skateboard', 'racing car', 'dragon egg', 'anvil', 'pickaxe',
      'portal gate', 'rocket launcher', 'gold medal', 'handheld console',
      'capture flag', 'battle bus',
    ],
    hard: [
      'graphics card', 'steering wheel', 'ender dragon', 'supply drop',
      'dual monitor desk', 'claw machine', 'dance pad', 'flight stick',
      'esports stage', 'pinball machine', 'racing simulator', 'laser turret',
      'mech suit', 'dungeon gate', 'boss arena', 'floating island',
      'cyberpunk bike', 'castle siege', 'space cruiser', 'monster truck',
      'medieval catapult', 'treasure map', 'pirate galleon', 'wizard tower',
      'lava moat', 'volcano fortress',
    ],
  },
  'Memes & Brainrot': {
    easy: [
      'clown', 'skull', 'stonks arrow', 'doge', 'pepe frog', 'troll face',
      'dumpster fire', 'toilet', 'banana peel', 'alien', 'rubber duck',
      'trash can', 'brain', 'brick', 'sponge', 'cheese wedge', 'cactus',
      'pickle', 'onion', 'sock', 'cat', 'racoon', 'pigeon', 'potato',
      'megaphone', 'clown wig',
    ],
    medium: [
      'this is fine dog', 'chad face', 'nyan cat', 'uno reverse card',
      'gigachad', 'shrek', 'rickroll mic', 'crying cat', 'rubber chicken',
      'grim reaper', 'sponge bob', 'patrick star', 'pikachu face',
      'cheems dog', 'keyboard cat', 'grumpy cat', 'dabbing stickman',
      'monke', 'pigeon with bread', 'goose with knife', 'banana cat',
      'frog on unicycle', 'shark with shoes', 'cat in box', 'gnome',
      'skeleton trumpet',
    ],
    hard: [
      'distracted boyfriend', 'woman yelling at cat', 'spiderman pointing',
      'coffin dance', 'bernie mittens', 'drake pointing', 'stonks man',
      'two buttons meme', 'expanding brain', 'doge with bat', 'buff doge',
      'cat at dinner table', 'burning house girl', 'pepe silvia board',
      'astronauts on moon', 'bus seat view', 'crying wojak mask',
      'skeleton on bench', 'clown putting makeup', 'horse on balcony',
      'goose chasing boy', 'cat wearing sunglasses', 'dog in burning room',
      'frog sipping tea', 'raccoon eating cotton candy', 'bear in suit',
    ],
  },
  'Social Media': {
    easy: [
      'ring light', 'microphone', 'camera', 'play button', 'bell icon',
      'heart like', 'hashtag', 'selfie stick', 'smartphone', 'tripod',
      'envelope', 'megaphone', 'speaker', 'headphones', 'laptop', 'pin',
      'bookmark', 'trash icon', 'magnifying glass', 'paper airplane',
      'padlock', 'speech bubble', 'star badge', 'camera lens', 'sd card',
      'wifi icon',
    ],
    medium: [
      'green screen', 'gimbal', 'podcast mic', 'blue checkmark',
      'filter crown', 'drone', 'webcam', 'silver plaque', 'gold plaque',
      'desk lamp', 'pop filter', 'mixer board', 'studio chair', 'photo frame',
      'memory stick', 'power strip', 'ring binder', 'polaroid photo',
      'movie camera', 'megaphone horn', 'neon sign', 'phone stand',
      'usb cable', 'camera flash', 'video cassette', 'walkie talkie',
    ],
    hard: [
      'streaming setup', 'unboxing box', 'paparazzi camera', 'billboard',
      'studio boom arm', 'clapperboard', 'red carpet', 'teleprompter',
      'soundproof booth', 'news desk', 'camera crane', 'recording studio',
      'vanity mirror', 'photo studio', 'magazine cover', 'cinema projector',
      'radio tower', 'satellite dish', 'press conference', 'stage spotlight',
      'dj turntable', 'concert stage', 'editing timeline', 'drone with camera',
      'street poster wall', 'cinema screen',
    ],
  },
  'Desi Gen Z': {
    easy: [
      'chai glass', 'auto rickshaw', 'samosa', 'chappal', 'cricket bat',
      'tiffin box', 'pressure cooker', 'ceiling fan', 'cricket stumps',
      'diya', 'kite', 'dhol', 'bucket', 'mug', 'lota', 'belan', 'jhumka',
      'bangle', 'mango', 'coconut', 'lantern', 'rangoli', 'kurta',
      'hand fan', 'broom', 'clay pot',
    ],
    medium: [
      'biryani handi', 'paan', 'scooty', 'water tank', 'mosquito racket',
      'train window', 'kite charkhi', 'jalebi', 'kulhad cup', 'steel thali',
      'nimbu mirchi', 'cooler', 'charpai', 'plastic stool', 'tablas',
      'harmonium', 'saree', 'turban', 'sherwani', 'tandoor', 'tawa',
      'mortar pestle', 'brass bell', 'garland', 'firecracker', 'matka pot',
    ],
    hard: [
      'chai tapri', 'street food cart', 'local train crowd', 'baraat horse',
      'auto meter', 'handpump', 'dhaba charpai', 'temple stairs',
      'ganesha idol', 'cricket stadium', 'wedding mandap', 'vegetable market',
      'banyan tree', 'water buffalo', 'tractor trolley', 'bullock cart',
      'camel cart', 'palace gate', 'spice market', 'bicycle rickshaw',
      'street cobbler', 'potter wheel', 'ferry boat', 'monsoon umbrella',
      'flower vendor', 'rooftop kite',
    ],
  },
  'College & Hostel': {
    easy: [
      'backpack', 'laptop', 'id card', 'alarm clock', 'bunk bed',
      'coffee mug', 'notebook', 'calculator', 'earphones', 'whiteboard',
      'pen', 'pencil', 'ruler', 'eraser', 'stapler', 'desk lamp', 'pillow',
      'water bottle', 'socks', 'sandals', 'chair', 'desk', 'folder',
      'sticky note', 'scissors', 'marker',
    ],
    medium: [
      'electric kettle', 'maggi bowl', 'extension board', 'projector',
      'canteen table', 'graduation cap', 'lab coat', 'bicycle', 'locker',
      'bookshelf', 'microscope', 'test tube', 'clipboard', 'globe',
      'magnifying glass', 'thermos flask', 'lunch tray', 'ceiling fan',
      'study table', 'bean bag', 'toaster', 'iron box', 'bedsheet',
      'dustbin', 'notice board', 'school bus',
    ],
    hard: [
      'mess food plate', 'hostel balcony', 'last benchers', 'exam hall desk',
      'laundry bucket', 'cycle stand', 'library shelf', 'chemistry lab',
      'lecture hall', 'auditorium stage', 'campus gate', 'trophy cabinet',
      'basketball court', 'ping pong table', 'vending machine', 'water cooler',
      'rooftop tank', 'dormitory room', 'computer lab', 'art easel',
      'bulletin board', 'parking shed', 'college canteen', 'bus stop',
      'sports locker', 'diploma scroll',
    ],
  },
  'Anime & OTT': {
    easy: [
      'lightsaber', 'ninja headband', 'dragon ball', 'mjolnir hammer',
      'spider web', 'crown', 'magic wand', 'bat signal', 'katana', 'mask',
      'shuriken', 'cape', 'shield', 'pirate hat', 'straw hat', 'pokeball',
      'scroll', 'wizard hat', 'bow', 'robot', 'ghost', 'dragon', 'fox',
      'sword', 'eye patch', 'ring',
    ],
    medium: [
      'iron man helmet', 'infinity gauntlet', 'death note', 'titan wall',
      'sorting hat', 'popcorn bucket', '3d glasses', 'kunai knife',
      'kunai', 'demon mask', 'broomstick', 'treasure chest', 'pirate flag',
      'spell book', 'crystal ball', 'laser gun', 'hoverboard', 'jetpack',
      'cape crusader', 'superhero boot', 'alien ship', 'samurai helmet',
      'mech hand', 'ramen bowl', 'magic carpet', 'glass slipper',
    ],
    hard: [
      'millennium falcon', 'spirited away train', 'gundam mech',
      'throne of swords', 'delorean time car', 'pokecenter', 'batmobile',
      'hogwarts castle', 'pirate ship', 'death star', 'giant titan',
      'dragon radar', 'cyberpunk city', 'ninja village', 'dojo arena',
      'floating castle', 'haunted mansion', 'spaceship bridge', 'ice palace',
      'volcano lair', 'wizard tower', 'jurassic gate', 'giant robot',
      'time portal', 'hidden temple', 'submarine',
    ],
  },
  'Dating & Red Flags': {
    easy: [
      'red flag', 'rose', 'love letter', 'broken heart', 'ring', 'ghost',
      'chat bubble', 'cactus', 'padlock', 'teddy bear', 'gift box',
      'candle', 'chocolate', 'key', 'cupid bow', 'balloon', 'lipstick',
      'perfume', 'mirror', 'coffee cup', 'umbrella', 'park bench',
      'lollipop', 'envelope', 'necklace', 'tulip',
    ],
    medium: [
      'bouquet', 'candlelight dinner', 'ferris wheel', 'couple umbrella',
      'chocolate box', 'movie tickets', 'kiss mark', 'heart balloon',
      'diamond ring', 'champagne glass', 'wine bottle', 'picnic basket',
      'heart locket', 'cupcake', 'photo frame', 'music box', 'teddy with heart',
      'swan boat', 'love lock bridge', 'rose petal', 'handbag', 'scarf',
      'dinner table', 'cinema seats', 'scooter ride', 'moonlight bench',
    ],
    hard: [
      'drive in theater', 'heart shaped pizza', 'airport goodbye',
      'photo booth strip', 'ice cream cart', 'carousel ride',
      'rooftop dinner', 'beach bonfire', 'flower shop', 'bakery window',
      'train platform', 'gondola boat', 'wedding cake', 'limousine',
      'hot air balloon', 'coffee shop table', 'museum hall', 'botanical garden',
      'carnival booth', 'bowling alley', 'skating rink', 'street cafe',
      'lighthouse pier', 'rainy bus stop', 'bicycle built for two',
      'sunset dock',
    ],
  },
  'Tech & AI': {
    easy: [
      'robot', 'rocket', 'usb drive', 'battery', 'wifi router',
      'smartwatch', 'hard drive', 'power bank', 'mousepad', 'plug',
      'laptop', 'chip', 'bulb', 'wire', 'magnet', 'gear', 'screen',
      'mouse', 'antenna', 'keyboard', 'camera', 'drone', 'speaker',
      'tablet', 'floppy disk', 'sim card',
    ],
    medium: [
      '3d printer', 'server rack', 'satellite', 'electric car',
      'solar panel', 'fingerprint scanner', 'mechanical keyboard',
      'microchip', 'webcam', 'vr goggles', 'charging dock', 'extension cord',
      'cooling fan', 'motherboard', 'laptop stand', 'monitor', 'projector',
      'laser printer', 'barcode scanner', 'robot dog', 'radar dish',
      'telescope', 'microscope', 'oscilloscope', 'headset', 'smart speaker',
    ],
    hard: [
      'mars rover', 'robotic arm', 'data center', 'foldable phone',
      'space station', 'circuit board', 'wind turbine', 'satellite dish',
      'rocket launchpad', 'self driving car', 'delivery drone',
      'humanoid robot', 'control room', 'submarine', 'radar tower',
      'solar farm', 'tesla coil', 'electric scooter', 'arcade cabinet',
      'hologram table', 'moon lander', 'cybernetic hand', 'particle ring',
      'quantum fridge', 'server room', 'space shuttle',
    ],
  },
  'Cravings & Street Food': {
    easy: [
      'pizza', 'burger', 'momos', 'ice cream', 'donut', 'french fries',
      'taco', 'sushi', 'boba tea', 'waffle', 'hotdog', 'cupcake', 'cookie',
      'popcorn', 'pretzel', 'banana', 'apple', 'mango', 'watermelon',
      'sandwich', 'cake', 'pancake', 'lollipop', 'corn', 'cheese', 'pie',
    ],
    medium: [
      'pani puri', 'shawarma', 'ramen bowl', 'croissant', 'cold coffee',
      'nachos', 'churros', 'hot dog', 'loaded fries', 'vada pav',
      'samosa plate', 'dosa', 'idli', 'spring roll', 'milkshake',
      'falooda', 'gulab jamun', 'jalebi', 'pav bhaji', 'pasta bowl',
      'burrito', 'onion rings', 'cheese toast', 'club sandwich', 'bagel',
      'cinnamon roll',
    ],
    hard: [
      'chocolate fountain', 'sushi platter', 'sizzler plate',
      'ice cream sundae', 'food truck', 'tandoori platter', 'pizza oven',
      'burger tower', 'noodle cart', 'street chaat stall', 'donut box',
      'waffle cone stand', 'barbecue grill', 'dimsum steamer', 'taco stand',
      'bakery display', 'coffee machine', 'fondue pot', 'charcuterie board',
      'bento box', 'ramen shop', 'ice cream truck', 'pancake stack',
      'dessert buffet', 'biryani pot', 'shawarma spit',
    ],
  },
  'Drip & Vibes': {
    easy: [
      'sneakers', 'hoodie', 'sunglasses', 'cap', 'watch', 'chain',
      'tote bag', 'skateboard', 'perfume bottle', 'beanie', 'jacket',
      'jeans', 'boots', 'ring', 'earrings', 'bracelet', 'belt', 'backpack',
      'mirror', 'lipstick', 'comb', 'hairbrush', 'socks', 'scarf', 'hat',
      'tie',
    ],
    medium: [
      'jordan high tops', 'cargo pants', 'varsity jacket', 'vinyl record',
      'lava lamp', 'polaroid camera', 'dumbbell', 'bucket hat', 'denim jacket',
      'leather boots', 'boombox', 'headphones', 'disco ball', 'palm tree',
      'neon cactus', 'surfboard', 'duffel bag', 'fanny pack', 'crocs',
      'roller skates', 'sun visor', 'trench coat', 'gold watch',
      'boxing gloves', 'guitar', 'turntable',
    ],
    hard: [
      'sneaker wall', 'neon sign', 'thrift store rack', 'skatepark ramp',
      'vintage jukebox', 'makeup vanity', 'walk in closet', 'shoe box tower',
      'fashion runway', 'barber chair', 'tattoo parlor', 'record store',
      'gym squat rack', 'surf shop', 'streetwear kiosk', 'jewelry display',
      'dressing mirror', 'hat stand', 'sunglasses display', 'concert stage',
      'rooftop lounge', 'coffee bar', 'graffiti wall', 'scooter',
      'convertible car', 'boutique window',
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
  const validDiffs: DifficultyKey[] =
    allowedDifficulties.length > 0
      ? allowedDifficulties
      : ['easy', 'medium', 'hard'];

  let slotDiffs: DifficultyKey[];
  if (validDiffs.length >= 3) {
    slotDiffs = ['easy', 'medium', 'hard'];
  } else if (validDiffs.length === 2) {
    const extra = validDiffs[Math.floor(Math.random() * 2)];
    slotDiffs = [validDiffs[0], validDiffs[1], extra];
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
