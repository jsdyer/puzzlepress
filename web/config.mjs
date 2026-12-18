// Keep published IDs and their word order stable so old issue links still work.
export const limits = { words: 14, minLetters: 3, maxLetters: 14, minSide: 10, maxSeed: 999999 };
export const defaults = { theme: 'sky', seed: 1997, level: 'classic' };

export const themes = {
  sky: {
    title: 'Observatory towns',
    words: ['Halifax', 'Burnaby', 'Edmonton', 'Saskatoon', 'Glenlea', 'Kingston', 'Montréal', 'Winnipeg'],
    note: 'Eight Canadian communities with observatories. Explore their telescopes in',
    link: ['Observatory Atlas', 'observatoryatlas']
  },
  coast: {
    title: 'Atlantic Canada',
    words: ['Dory', 'Lobster', 'Puffin', 'Lighthouse', 'Wharf', 'Fiddle', 'Tides', 'Schooner']
  },
  midway: {
    title: 'On the midway',
    words: ['Carousel', 'Coaster', 'Tickets', 'Popcorn', 'Wheel', 'Bumper', 'Games', 'Swing'],
    note: 'Plan a day at a Canadian amusement park with',
    link: ['Midway Atlas', 'midwayatlas']
  },
  circuits: {
    title: 'Circuit workshop',
    words: ['Resistor', 'LED', 'Wire', 'Volt', 'Battery', 'Switch', 'Diode', 'Current'],
    note: 'Take these parts to the workbench in',
    link: ['Circuit Bench', 'circuitbench']
  },
  diamond: {
    title: 'At the ballpark',
    words: ['Inning', 'Bullpen', 'Catcher', 'Double', 'Glove', 'Diamond', 'Dugout', 'Pitcher']
  },
  nature: {
    title: 'Canadian wildlife',
    words: ['Moose', 'Beluga', 'Beaver', 'Bison', 'Caribou', 'Loon', 'Lynx', 'Otter']
  }
};

// Use four brief labels in each story. Each label gets a different slot.
export const stories = {
  trains: {
    title: 'Last train home',
    question: 'Four friends sit in one row on a train to Halifax. Who sits where, from left to right?',
    names: ['Alex', 'Jules', 'Mina', 'Roy']
  },
  stage: {
    title: 'Festival lineup',
    question: 'Each act plays once at the summer fair. Who plays first, second, third and fourth?',
    names: ['Comets', 'Owls', 'Arrows', 'Jets']
  },
  race: {
    title: 'The canoe race',
    question: 'Four teams cross the finish line with no ties. In what order do they finish?',
    names: ['Birch', 'Maple', 'Pine', 'Elm']
  }
};
