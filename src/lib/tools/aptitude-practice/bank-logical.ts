/**
 * Logical reasoning questions. Original. Every answer that can be computed is recomputed in
 * answers.test.ts (series, codes, family trees, directions, syllogisms by brute force, seating by
 * trying every arrangement).
 */
import { type Options, type Question, fixed, mc } from "./types";

const SYL: Options = ["Only I follows", "Only II follows", "Both I and II follow", "Neither I nor II follows"];
const SYL_EITHER: Options = ["Only I follows", "Only II follows", "Either I or II follows", "Neither I nor II follows"];

export const LOGICAL: Question[] = [
  // ---------- letter series ----------
  mc({ id: "l-ser-01", topic: "letter-series", difficulty: "easy", text: "Find the next letter: A, C, E, G, ?", explanation: "Each letter skips one: A (+2) C (+2) E (+2) G (+2) I." }, "I", ["H", "J", "K"]),
  mc({ id: "l-ser-02", topic: "letter-series", difficulty: "easy", text: "Find the next letter: Z, X, V, T, ?", explanation: "Go back two letters each time: T − 2 = R." }, "R", ["S", "Q", "P"]),
  mc({ id: "l-ser-03", topic: "letter-series", difficulty: "easy", text: "Find the next letter: B, E, H, K, ?", explanation: "Add 3 each time: K (11) + 3 = N (14)." }, "N", ["M", "O", "L"]),
  mc({ id: "l-ser-04", topic: "letter-series", difficulty: "medium", text: "Find the next pair: AZ, BY, CX, DW, ?", explanation: "The first letter moves forward (A, B, C, D, E) and the second moves back (Z, Y, X, W, V): EV." }, "EV", ["EU", "FV", "VE"]),
  mc({ id: "l-ser-05", topic: "letter-series", difficulty: "medium", text: "Find the next letter: A, B, D, G, K, ?", explanation: "The gaps grow by one: +1, +2, +3, +4, then +5. K (11) + 5 = P (16)." }, "P", ["O", "Q", "N"]),
  mc({ id: "l-ser-06", topic: "letter-series", difficulty: "medium", text: "Find the next group: BDF, CEG, DFH, ?", explanation: "Each letter in the group moves forward by one: B→C→D→E, D→E→F→G, F→G→H→I. Next is EGI." }, "EGI", ["EFG", "DGI", "EHJ"]),
  mc({ id: "l-ser-07", topic: "letter-series", difficulty: "hard", text: "Find the next term: C3, F6, I9, L12, ?", explanation: "The letter moves forward 3 places and the number is the letter's position: L (12) + 3 = O (15), so O15." }, "O15", ["N15", "O14", "P16"]),
  mc(
    { id: "l-ser-08", topic: "letter-series", difficulty: "hard", text: "Find the next group: AB, DEF, HIJK, ?", explanation: "Each group is one letter longer and one letter is skipped between groups: AB (skip C) DEF (skip G) HIJK (skip L) MNOPQ." },
    "MNOPQ",
    ["LMNOP", "MNOP", "NOPQR"],
  ),

  // ---------- coding and decoding ----------
  mc({ id: "l-code-01", topic: "coding-decoding", difficulty: "easy", text: "If CAT is written as DBU, how is DOG written?", explanation: "Each letter moves one place forward: D→E, O→P, G→H. DOG becomes EPH." }, "EPH", ["EPG", "CNF", "FQI"]),
  mc({ id: "l-code-02", topic: "coding-decoding", difficulty: "easy", text: "If LAMP is written as ODPS, how is BOOK written?", explanation: "Each letter moves three places forward: B→E, O→R, O→R, K→N. BOOK becomes ERRN." }, "ERRN", ["ERRM", "DQQM", "EQQN"]),
  mc(
    { id: "l-code-03", topic: "coding-decoding", difficulty: "medium", text: "In a code, each letter is replaced by the letter two places before it in the alphabet. How is FRIEND written?", explanation: "F→D, R→P, I→G, E→C, N→L, D→B: DPGCLB." },
    "DPGCLB",
    ["HTKGPF", "DPGCMB", "EQHDMC"],
  ),
  mc(
    { id: "l-code-04", topic: "coding-decoding", difficulty: "medium", text: "If GIRL is written as TRIO, how is BOYS written?", explanation: "Each letter is replaced by its mirror in the alphabet (A↔Z, B↔Y, …): G↔T, I↔R, R↔I, L↔O. So B→Y, O→L, Y→B, S→H: YLBH." },
    "YLBH",
    ["YMBH", "XLBG", "YLCH"],
  ),
  mc(
    { id: "l-code-05", topic: "coding-decoding", difficulty: "easy", text: "If A = 1, B = 2, C = 3 and so on, and BAD = 7, what is FACE?", explanation: "Add the letter positions: F (6) + A (1) + C (3) + E (5) = 15." },
    "15",
    ["14", "16", "18"],
  ),
  mc({ id: "l-code-06", topic: "coding-decoding", difficulty: "easy", text: "If PENCIL is written as LICNEP, how is ERASER written?", explanation: "The word is written backwards. ERASER backwards is RESARE." }, "RESARE", ["RESAER", "REASRE", "ERESAR"]),
  mc(
    { id: "l-code-07", topic: "coding-decoding", difficulty: "hard", text: "If TABLE is written as UZCKF, how is CHAIR written?", explanation: "Letters move +1, −1, +1, −1, +1 in turn: T→U, A→Z, B→C, L→K, E→F. CHAIR: C→D, H→G, A→B, I→H, R→S = DGBHS." },
    "DGBHS",
    ["DIBJS", "BGZHQ", "DGBJS"],
  ),
  mc(
    { id: "l-code-08", topic: "coding-decoding", difficulty: "hard", text: "If CODE is written as FEPD, how is SEND written?", explanation: "Write the word backwards (CODE → EDOC), then move each letter one place forward (FEPD). SEND → DNES → EOFT." },
    "EOFT",
    ["TFOE", "DNES", "EOFS"],
  ),

  // ---------- blood relations ----------
  mc({ id: "l-rel-01", topic: "blood-relations", difficulty: "easy", text: "A is the father of B. B is the sister of C. How is A related to C?", explanation: "B and C share a parent, so A, B's father, is also C's father." }, "Father", ["Uncle", "Grandfather", "Brother"]),
  mc({ id: "l-rel-02", topic: "blood-relations", difficulty: "easy", text: "P is the brother of Q. Q is the daughter of R. How is P related to R?", explanation: "Q is R's child and P is Q's brother, so P is also R's child. P is male: R's son." }, "Son", ["Brother", "Nephew", "Grandson"]),
  mc(
    { id: "l-rel-03", topic: "blood-relations", difficulty: "medium", text: "Pointing to a boy, Neha said, “His mother is the only daughter of my mother.” How is Neha related to the boy?", explanation: "The only daughter of Neha's mother is Neha herself. So Neha is the boy's mother." },
    "Mother",
    ["Sister", "Aunt", "Grandmother"],
  ),
  mc(
    { id: "l-rel-04", topic: "blood-relations", difficulty: "medium", text: "X is the son of Y. Y is the brother of Z. Z is the mother of W. How is X related to W?", explanation: "Y and Z are siblings. X is Y's child and W is Z's child, so X and W are cousins." },
    "Cousin",
    ["Brother", "Nephew", "Uncle"],
  ),
  mc({ id: "l-rel-05", topic: "blood-relations", difficulty: "medium", text: "M is the wife of N. N is the son of O. How is M related to O?", explanation: "M is married to O's son, so M is O's daughter-in-law." }, "Daughter-in-law", ["Daughter", "Sister-in-law", "Niece"]),
  mc(
    { id: "l-rel-06", topic: "blood-relations", difficulty: "medium", text: "K is the mother of L. L is the husband of M. N is the son of L and M. How is K related to N?", explanation: "K is the mother of N's father L, so K is N's grandmother." },
    "Grandmother",
    ["Mother", "Aunt", "Mother-in-law"],
  ),
  mc(
    { id: "l-rel-07", topic: "blood-relations", difficulty: "hard", text: "A is B's brother. C is A's mother. D is C's father. E is D's son. How is E related to B?", explanation: "C is the mother of A and B. D is C's father, and E, D's son, is C's brother. A mother's brother is an uncle." },
    "Uncle",
    ["Grandfather", "Father", "Cousin"],
  ),
  mc(
    { id: "l-rel-08", topic: "blood-relations", difficulty: "hard", text: "Introducing a woman, Ravi said, “She is the daughter of the only son of my father's father.” How is the woman related to Ravi?", explanation: "The only son of Ravi's father's father is Ravi's father. His daughter is Ravi's sister." },
    "Sister",
    ["Cousin", "Niece", "Aunt"],
  ),
  mc(
    { id: "l-rel-09", topic: "blood-relations", difficulty: "medium", text: "A woman says, “Raj is the son of my father's only daughter.” How is Raj related to the woman?", explanation: "Her father's only daughter is the woman herself, so Raj is her son." },
    "Son",
    ["Nephew", "Brother", "Cousin"],
  ),

  // ---------- directions ----------
  mc({ id: "l-dir-01", topic: "directions", difficulty: "easy", text: "Anil walks 5 km north and then 12 km east. How far is he from where he started?", explanation: "The two legs are at right angles: √(5² + 12²) = √169 = 13 km." }, "13 km", ["17 km", "7 km", "12 km"]),
  mc({ id: "l-dir-02", topic: "directions", difficulty: "easy", text: "Sara faces north. She turns right, then right again. Which direction does she face now?", explanation: "North → right → east → right → south." }, "South", ["East", "West", "North"]),
  mc(
    { id: "l-dir-03", topic: "directions", difficulty: "medium", text: "Dev walks 10 m south, turns left and walks 6 m, then turns left again and walks 10 m. Where is he now from his starting point?", explanation: "Facing south, a left turn faces east: 6 m east. Another left faces north: 10 m north, back level with the start. He is 6 m east of the start." },
    "6 m east",
    ["6 m west", "16 m east", "10 m north"],
  ),
  mc({ id: "l-dir-04", topic: "directions", difficulty: "medium", text: "A is 4 km west of B. C is 3 km north of B. What is the distance between A and C?", explanation: "A, B and C form a right angle at B: √(4² + 3²) = 5 km." }, "5 km", ["7 km", "1 km", "6 km"]),
  mc(
    { id: "l-dir-05", topic: "directions", difficulty: "medium", text: "Tara faces east and turns 135° anticlockwise. Which direction does she face now?", explanation: "90° anticlockwise from east is north; another 45° is north-west." },
    "North-west",
    ["North-east", "South-west", "West"],
  ),
  mc(
    { id: "l-dir-06", topic: "directions", difficulty: "medium", text: "Kabir walks 20 m north, turns right and walks 15 m, then turns right again and walks 20 m. How far is he from the start?", explanation: "North 20, east 15, south 20: he ends 15 m east of the start." },
    "15 m",
    ["25 m", "35 m", "55 m"],
  ),
  mc(
    { id: "l-dir-07", topic: "directions", difficulty: "hard", text: "Rohan walks 3 km east, 4 km north, 6 km west and then 8 km south. Where is he now from his starting point?", explanation: "East–west: 3 − 6 = 3 km west. North–south: 4 − 8 = 4 km south. Distance = √(3² + 4²) = 5 km, to the south-west." },
    "5 km south-west",
    ["5 km north-west", "7 km south-west", "5 km south-east"],
  ),
  mc(
    { id: "l-dir-08", topic: "directions", difficulty: "hard", text: "Late one evening, before sunset, Asha's shadow falls exactly to her right. Which direction is she facing?", explanation: "In the evening the sun is in the west, so shadows fall to the east. If east is on her right, she is facing north." },
    "North",
    ["South", "East", "West"],
  ),

  // ---------- syllogisms ----------
  fixed(
    {
      id: "l-syl-01",
      topic: "syllogisms",
      difficulty: "easy",
      text: "Statements: All cats are animals. All animals are living things.\nConclusions: I. All cats are living things. II. Some living things are cats.",
      explanation: "Cats sit inside animals, which sit inside living things, so I follows. Since every cat is a living thing, some living things are cats: II follows too.",
    },
    SYL,
    2,
  ),
  fixed(
    {
      id: "l-syl-02",
      topic: "syllogisms",
      difficulty: "easy",
      text: "Statements: All pens are blue. No blue thing is heavy.\nConclusions: I. No pen is heavy. II. Some heavy things are pens.",
      explanation: "Every pen is blue and nothing blue is heavy, so no pen is heavy: I follows and II contradicts it.",
    },
    SYL,
    0,
  ),
  fixed(
    {
      id: "l-syl-03",
      topic: "syllogisms",
      difficulty: "medium",
      text: "Statements: Some books are pens. All pens are rulers.\nConclusions: I. Some books are rulers. II. All rulers are books.",
      explanation: "The books that are pens are also rulers, so I follows. Rulers may include things that are not books, so II does not follow.",
    },
    SYL,
    0,
  ),
  fixed(
    {
      id: "l-syl-04",
      topic: "syllogisms",
      difficulty: "medium",
      text: "Statements: All roses are flowers. Some flowers are red.\nConclusions: I. Some roses are red. II. Some red things are flowers.",
      explanation: "The red flowers need not be roses, so I does not follow. II just restates the second statement the other way round, so it follows.",
    },
    SYL,
    1,
  ),
  fixed(
    {
      id: "l-syl-05",
      topic: "syllogisms",
      difficulty: "medium",
      text: "Statements: No doctor is a singer. Some singers are dancers.\nConclusions: I. Some dancers are not doctors. II. No dancer is a doctor.",
      explanation: "The dancers who are singers cannot be doctors, so I follows. Other dancers may be doctors, so II does not follow.",
    },
    SYL,
    0,
  ),
  fixed(
    {
      id: "l-syl-06",
      topic: "syllogisms",
      difficulty: "hard",
      text: "Statements: Some cups are plates. Some plates are spoons.\nConclusions: I. Some cups are spoons. II. No cup is a spoon.",
      explanation: "Neither conclusion is certain on its own, but one of them must be true: either some cup is a spoon or none is. So either I or II follows.",
    },
    SYL_EITHER,
    2,
  ),
  fixed(
    {
      id: "l-syl-07",
      topic: "syllogisms",
      difficulty: "hard",
      text: "Statements: All chairs are tables. All tables are desks. Some desks are boxes.\nConclusions: I. Some boxes are chairs. II. All chairs are desks.",
      explanation: "Chairs sit inside tables, inside desks, so II follows. The boxes that are desks need not be chairs, so I does not follow.",
    },
    SYL,
    1,
  ),
  fixed(
    {
      id: "l-syl-08",
      topic: "syllogisms",
      difficulty: "medium",
      text: "Statements: No apple is a mango. All mangoes are fruits.\nConclusions: I. Some fruits are not apples. II. No fruit is an apple.",
      explanation: "Mangoes are fruits that are not apples, so I follows. Nothing stops some apples from being fruits, so II does not follow.",
    },
    SYL,
    0,
  ),
  fixed(
    {
      id: "l-syl-09",
      topic: "syllogisms",
      difficulty: "hard",
      text: "Statements: Some keys are locks. No lock is a door.\nConclusions: I. Some doors are keys. II. Some keys are not doors.",
      explanation: "The keys that are locks cannot be doors, so II follows. Whether any key is a door is not known, so I does not follow.",
    },
    SYL,
    1,
  ),

  // ---------- seating and ranking ----------
  mc(
    {
      id: "l-seat-01",
      topic: "seating",
      difficulty: "easy",
      text: "Five friends A, B, C, D and E sit in a row facing north. C is in the middle. A is at the left end. B sits immediately to the right of A. E is not at the right end. Who is at the right end?",
      explanation: "From the left: A, B, C. E cannot be at the right end, so E is fourth and D is fifth.",
    },
    "D",
    ["E", "B", "C"],
  ),
  mc({ id: "l-seat-02", topic: "seating", difficulty: "easy", text: "In a row of children, Riya is 8th from the left and 13th from the right. How many children are in the row?", explanation: "8 + 13 − 1 = 20 (Riya is counted in both)." }, "20", ["21", "19", "22"]),
  mc({ id: "l-seat-03", topic: "seating", difficulty: "easy", text: "In a row of 35 students, Meena is 14th from the left. What is her position from the right?", explanation: "35 − 14 + 1 = 22." }, "22nd", ["21st", "23rd", "20th"]),
  mc(
    {
      id: "l-seat-04",
      topic: "seating",
      difficulty: "medium",
      text: "Four people A, B, C and D sit around a square table facing the centre. A sits opposite C. B is immediately to the left of A. Who is immediately to the right of A?",
      explanation: "A and C take opposite seats. B takes the seat on A's left, so D takes the seat on A's right.",
    },
    "D",
    ["B", "C", "Cannot be determined"],
  ),
  mc(
    {
      id: "l-seat-05",
      topic: "seating",
      difficulty: "medium",
      text: "Six friends A, B, C, D, E and F sit around a round table facing the centre. A is opposite D. B is immediately to the right of A. C is immediately to the left of D. E is not next to A. Who sits immediately to the left of A?",
      explanation: "Place A and D opposite. B takes the seat on A's right and C the seat on D's left. Two seats remain: one next to A, one not. E cannot be next to A, so F sits on A's left.",
    },
    "F",
    ["E", "B", "C"],
  ),
  mc(
    {
      id: "l-seat-06",
      topic: "seating",
      difficulty: "medium",
      text: "Six people P, Q, R, S, T and U sit in a row facing north. P is at the left end and R at the right end. Q sits immediately to the left of R. S sits between T and U, next to both. T is not next to P. Who sits second from the left?",
      explanation: "Q is fifth and R sixth. T, S and U fill seats 2 to 4 with S in the middle. T cannot be in seat 2 (next to P), so U is second, S third and T fourth.",
    },
    "U",
    ["T", "S", "Q"],
  ),
  mc(
    {
      id: "l-seat-07",
      topic: "seating",
      difficulty: "hard",
      text: "Seven people J, K, L, M, N, O and P sit in a row facing north. M is in the middle. J is at one end. K is second to the right of J. L sits immediately to the right of M. N is not at an end. O sits immediately to the left of P. Who sits between J and K?",
      explanation: "K is two seats to J's right, so J must be at the left end (seat 1) and K in seat 3. M is 4th and L 5th. Seats 2, 6 and 7 remain; O and P must be side by side, so they take 6 and 7, and N takes seat 2, between J and K.",
    },
    "N",
    ["O", "M", "P"],
  ),
  mc(
    {
      id: "l-seat-08",
      topic: "seating",
      difficulty: "hard",
      text: "Five people A, B, C, D and E sit in a row facing south. C is in the middle. B is at the east end. D sits immediately to the left of C. E is not at an end. Who sits at the west end?",
      explanation: "Facing south, a person's left is east. So B is at the east end, D next to C on the east side, C in the middle. E is not at an end, so E is next to C on the west side, and A is at the west end.",
    },
    "A",
    ["E", "D", "B"],
  ),

  // ---------- odd one out ----------
  mc({ id: "l-odd-01", topic: "odd-one-out", difficulty: "easy", text: "Which number is the odd one out? 3, 5, 9, 11", explanation: "3, 5 and 11 are prime numbers. 9 = 3 × 3 is not." }, "9", ["3", "5", "11"]),
  mc({ id: "l-odd-02", topic: "odd-one-out", difficulty: "easy", text: "Which number is the odd one out? 16, 25, 36, 48", explanation: "16, 25 and 36 are perfect squares. 48 is not." }, "48", ["16", "25", "36"]),
  mc({ id: "l-odd-03", topic: "odd-one-out", difficulty: "medium", text: "Which number is the odd one out? 27, 64, 100, 125", explanation: "27, 64 and 125 are cubes (3³, 4³, 5³). 100 is not a cube." }, "100", ["27", "64", "125"]),
  mc({ id: "l-odd-04", topic: "odd-one-out", difficulty: "medium", text: "Which group is the odd one out? ACE, BDF, GIK, MNP", explanation: "In ACE, BDF and GIK each letter skips one. MNP skips none and then one." }, "MNP", ["ACE", "BDF", "GIK"]),
  mc({ id: "l-odd-05", topic: "odd-one-out", difficulty: "hard", text: "Which pair is the odd one out? (3, 9), (4, 16), (5, 25), (6, 30)", explanation: "In the others the second number is the square of the first. 6² = 36, not 30." }, "(6, 30)", ["(3, 9)", "(4, 16)", "(5, 25)"]),
  mc({ id: "l-odd-06", topic: "odd-one-out", difficulty: "easy", text: "Which word is the odd one out? Apple, Mango, Carrot, Banana", explanation: "Apple, mango and banana are fruits. A carrot is a vegetable." }, "Carrot", ["Apple", "Mango", "Banana"]),
  mc({ id: "l-odd-07", topic: "odd-one-out", difficulty: "easy", text: "Which word is the odd one out? Rupee, Dollar, Euro, Kilogram", explanation: "Rupee, dollar and euro are currencies. A kilogram is a unit of mass." }, "Kilogram", ["Rupee", "Dollar", "Euro"]),
  mc({ id: "l-odd-08", topic: "odd-one-out", difficulty: "medium", text: "Which word is the odd one out? Triangle, Square, Cube, Pentagon", explanation: "Triangle, square and pentagon are flat shapes. A cube is solid (three-dimensional)." }, "Cube", ["Triangle", "Square", "Pentagon"]),
  mc({ id: "l-odd-09", topic: "odd-one-out", difficulty: "medium", text: "Which is the odd one out? Mercury, Venus, Moon, Mars", explanation: "Mercury, Venus and Mars are planets. The Moon is a natural satellite of Earth." }, "Moon", ["Mercury", "Venus", "Mars"]),
];
