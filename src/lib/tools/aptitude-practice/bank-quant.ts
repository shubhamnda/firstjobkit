/**
 * Quantitative aptitude questions. Original. Every answer is recomputed in answers.test.ts.
 */
import { type DataTable, type Question, fixed, mc } from "./types";

export const STATIONERY: DataTable = {
  caption: "Units sold by a stationery shop, January to May",
  head: ["Month", "Pens", "Notebooks"],
  rows: [
    ["Jan", 120, 80],
    ["Feb", 150, 90],
    ["Mar", 90, 110],
    ["Apr", 180, 100],
    ["May", 160, 120],
  ],
};

export const PLACEMENTS: DataTable = {
  caption: "Final-year students and placements by department",
  head: ["Department", "Students", "Placed"],
  rows: [
    ["Computer science", 120, 96],
    ["Electronics", 100, 75],
    ["Mechanical", 80, 48],
    ["Civil", 100, 61],
  ],
};

export const COMPANY: DataTable = {
  caption: "Revenue and expenses of a company (₹ lakh)",
  head: ["Year", "Revenue", "Expenses"],
  rows: [
    ["2021", 40, 30],
    ["2022", 50, 35],
    ["2023", 45, 36],
    ["2024", 60, 42],
  ],
};

export const QUANT: Question[] = [
  // ---------- percentages ----------
  mc({ id: "q-pct-01", topic: "percentages", difficulty: "easy", text: "What is 18% of 650?", explanation: "18% of 650 = 0.18 × 650 = 117." }, "117", ["107", "112", "127"]),
  mc({ id: "q-pct-02", topic: "percentages", difficulty: "easy", text: "What percent of 80 is 12?", explanation: "12 ÷ 80 × 100 = 15%." }, "15%", ["12%", "18%", "20%"]),
  mc(
    { id: "q-pct-03", topic: "percentages", difficulty: "easy", text: "A number increased by 25% becomes 300. What is the number?", explanation: "The number × 1.25 = 300, so the number = 300 ÷ 1.25 = 240." },
    "240",
    ["225", "250", "275"],
  ),
  mc(
    { id: "q-pct-04", topic: "percentages", difficulty: "medium", text: "The price of a phone rises by 20% and then falls by 20%. What is the overall change?", explanation: "1.20 × 0.80 = 0.96 of the original price, so the price falls by 4%." },
    "4% decrease",
    ["No change", "4% increase", "2% decrease"],
  ),
  mc(
    {
      id: "q-pct-05",
      topic: "percentages",
      difficulty: "medium",
      text: "In an election between two candidates, the winner got 58% of the valid votes and won by 4,800 votes. How many valid votes were cast?",
      explanation: "The loser got 42%, so the margin is 58% − 42% = 16% of the votes. 16% = 4,800, so 100% = 4,800 ÷ 0.16 = 30,000.",
    },
    "30,000",
    ["28,000", "32,000", "36,000"],
  ),
  mc(
    { id: "q-pct-06", topic: "percentages", difficulty: "medium", text: "Asha's salary is 25% more than Ben's. By what percent is Ben's salary less than Asha's?", explanation: "Take Ben = 100, Asha = 125. Ben is 25 less than 125: 25 ÷ 125 × 100 = 20%." },
    "20%",
    ["25%", "15%", "22.5%"],
  ),
  mc(
    {
      id: "q-pct-07",
      topic: "percentages",
      difficulty: "hard",
      text: "A town has 50,000 people. The population grows by 10% in the first year and 8% in the second. What is it after two years?",
      explanation: "50,000 × 1.10 = 55,000. Then 55,000 × 1.08 = 59,400.",
    },
    "59,400",
    ["59,000", "58,800", "60,000"],
  ),
  mc(
    {
      id: "q-pct-08",
      topic: "percentages",
      difficulty: "hard",
      text: "A student needs 40% of the maximum marks to pass. She scored 178 marks and failed by 22 marks. What are the maximum marks?",
      explanation: "The pass mark is 178 + 22 = 200. 40% of the maximum is 200, so the maximum is 200 ÷ 0.40 = 500.",
    },
    "500",
    ["450", "550", "600"],
  ),

  // ---------- profit and loss ----------
  mc({ id: "q-pl-01", topic: "profit-loss", difficulty: "easy", text: "A bag bought for ₹800 is sold for ₹920. What is the profit percent?", explanation: "Profit = 920 − 800 = 120. Profit % = 120 ÷ 800 × 100 = 15%." }, "15%", ["12%", "13%", "20%"]),
  mc(
    { id: "q-pl-02", topic: "profit-loss", difficulty: "easy", text: "A shopkeeper sells a jacket for ₹1,080 at a loss of 10%. What was the cost price?", explanation: "Selling price = 90% of cost, so cost = 1,080 ÷ 0.90 = ₹1,200." },
    "₹1,200",
    ["₹1,188", "₹1,150", "₹1,250"],
  ),
  mc(
    { id: "q-pl-03", topic: "profit-loss", difficulty: "easy", text: "A watch is marked at ₹1,500 and sold at a 12% discount. What is the selling price?", explanation: "Discount = 12% of 1,500 = 180. Selling price = 1,500 − 180 = ₹1,320." },
    "₹1,320",
    ["₹1,380", "₹1,300", "₹1,350"],
  ),
  mc(
    {
      id: "q-pl-04",
      topic: "profit-loss",
      difficulty: "medium",
      text: "The cost price of 12 pens equals the selling price of 10 pens. What is the profit percent?",
      explanation: "Let one pen cost ₹1. Then 10 pens sell for ₹12, so one pen sells for ₹1.20. Profit = 0.20 on 1, which is 20%.",
    },
    "20%",
    ["16.67%", "25%", "12%"],
  ),
  mc(
    {
      id: "q-pl-05",
      topic: "profit-loss",
      difficulty: "medium",
      text: "A trader marks goods 40% above cost and then gives a 10% discount. What is the profit percent?",
      explanation: "Selling price = 1.40 × 0.90 = 1.26 times the cost, so the profit is 26%.",
    },
    "26%",
    ["30%", "36%", "24%"],
  ),
  mc(
    {
      id: "q-pl-06",
      topic: "profit-loss",
      difficulty: "hard",
      text: "Two phones are sold for ₹9,900 each. One is sold at a 10% profit and the other at a 10% loss. What is the overall result?",
      explanation: "Costs: 9,900 ÷ 1.1 = 9,000 and 9,900 ÷ 0.9 = 11,000, total 20,000. Sales total 19,800. Loss = 200 on 20,000 = 1% loss.",
    },
    "1% loss",
    ["No profit, no loss", "1% profit", "2% loss"],
  ),
  mc(
    {
      id: "q-pl-07",
      topic: "profit-loss",
      difficulty: "hard",
      text: "By selling a lamp for ₹612, a seller loses 15%. At what price should it be sold to make a 10% profit?",
      explanation: "Cost = 612 ÷ 0.85 = 720. For a 10% profit: 720 × 1.10 = ₹792.",
    },
    "₹792",
    ["₹765", "₹780", "₹810"],
  ),

  // ---------- ratios ----------
  mc({ id: "q-rat-01", topic: "ratios", difficulty: "easy", text: "₹1,200 is divided between A and B in the ratio 3 : 5. What is B's share?", explanation: "B gets 5 of 8 parts: 1,200 × 5 ÷ 8 = ₹750." }, "₹750", ["₹450", "₹720", "₹800"]),
  mc(
    { id: "q-rat-02", topic: "ratios", difficulty: "easy", text: "₹5,400 is shared among three friends in the ratio 2 : 3 : 4. What is the largest share?", explanation: "Total parts = 9. The largest share = 5,400 × 4 ÷ 9 = ₹2,400." },
    "₹2,400",
    ["₹1,800", "₹2,160", "₹2,700"],
  ),
  mc({ id: "q-rat-03", topic: "ratios", difficulty: "medium", text: "If a : b = 2 : 3 and b : c = 4 : 5, what is a : c?", explanation: "a : c = (a/b) × (b/c) = (2/3) × (4/5) = 8/15, so a : c = 8 : 15." }, "8 : 15", ["2 : 5", "10 : 12", "6 : 5"]),
  mc(
    {
      id: "q-rat-04",
      topic: "ratios",
      difficulty: "medium",
      text: "The ages of Priya and Kiran are in the ratio 5 : 7. After 6 years the ratio will be 3 : 4. What is Priya's present age?",
      explanation: "Let the ages be 5x and 7x. (5x + 6) ÷ (7x + 6) = 3 ÷ 4, so 20x + 24 = 21x + 18 and x = 6. Priya is 5 × 6 = 30.",
    },
    "30 years",
    ["25 years", "35 years", "36 years"],
  ),
  mc(
    {
      id: "q-rat-05",
      topic: "ratios",
      difficulty: "medium",
      text: "A 60-litre mixture has milk and water in the ratio 7 : 3. How much water must be added to make the ratio 3 : 2?",
      explanation: "Milk = 42 L, water = 18 L. For 42 : (18 + w) = 3 : 2, 18 + w = 28, so w = 10 litres.",
    },
    "10 litres",
    ["8 litres", "12 litres", "15 litres"],
  ),
  mc(
    {
      id: "q-rat-06",
      topic: "ratios",
      difficulty: "medium",
      text: "Two numbers are in the ratio 4 : 7. If 5 is added to each, the ratio becomes 3 : 5. What is the smaller number?",
      explanation: "(4x + 5) ÷ (7x + 5) = 3 ÷ 5, so 20x + 25 = 21x + 15 and x = 10. The smaller number is 40.",
    },
    "40",
    ["28", "35", "44"],
  ),
  mc(
    {
      id: "q-rat-07",
      topic: "ratios",
      difficulty: "hard",
      text: "The salaries of A, B and C are in the ratio 2 : 3 : 5. They get raises of 15%, 10% and 20% respectively. What is the new ratio?",
      explanation: "New salaries: 2 × 1.15 = 2.3, 3 × 1.10 = 3.3, 5 × 1.20 = 6. Multiply by 10: 23 : 33 : 60.",
    },
    "23 : 33 : 60",
    ["3 : 3 : 6", "23 : 30 : 60", "2 : 3 : 6"],
  ),

  // ---------- time and work ----------
  mc(
    { id: "q-tw-01", topic: "time-work", difficulty: "easy", text: "6 workers build a wall in 10 days. How many days would 15 workers take, working at the same rate?", explanation: "Total work = 6 × 10 = 60 worker-days. 60 ÷ 15 = 4 days." },
    "4 days",
    ["5 days", "6 days", "25 days"],
  ),
  mc(
    { id: "q-tw-02", topic: "time-work", difficulty: "easy", text: "A can finish a job in 12 days and B in 18 days. How long will they take working together?", explanation: "Together per day: 1/12 + 1/18 = 3/36 + 2/36 = 5/36. Time = 36 ÷ 5 = 7.2 days." },
    "7.2 days",
    ["15 days", "6 days", "7.5 days"],
  ),
  mc(
    { id: "q-tw-03", topic: "time-work", difficulty: "medium", text: "A and B together finish a task in 8 days. A alone takes 12 days. How long would B take alone?", explanation: "B's rate = 1/8 − 1/12 = 3/24 − 2/24 = 1/24, so B takes 24 days." },
    "24 days",
    ["20 days", "16 days", "4 days"],
  ),
  mc(
    {
      id: "q-tw-04",
      topic: "time-work",
      difficulty: "medium",
      text: "A can do a job in 20 days and B in 30 days. They work together for 6 days, then A leaves. How many more days does B need to finish?",
      explanation: "In 6 days they do 6 × (1/20 + 1/30) = 6 × 5/60 = 1/2 of the job. B does the other 1/2 at 1/30 per day: 15 days.",
    },
    "15 days",
    ["12 days", "18 days", "9 days"],
  ),
  mc(
    { id: "q-tw-05", topic: "time-work", difficulty: "medium", text: "Pipe A fills a tank in 6 hours. Pipe B empties it in 9 hours. If both are open, how long does it take to fill the empty tank?", explanation: "Net rate = 1/6 − 1/9 = 3/18 − 2/18 = 1/18 per hour, so 18 hours." },
    "18 hours",
    ["15 hours", "3.6 hours", "12 hours"],
  ),
  mc(
    { id: "q-tw-06", topic: "time-work", difficulty: "hard", text: "A is twice as efficient as B. Together they finish a job in 14 days. How long would A take alone?", explanation: "If B does r per day, A does 2r. 3r = 1/14, so r = 1/42 and A's rate is 2/42 = 1/21. A takes 21 days." },
    "21 days",
    ["28 days", "42 days", "18 days"],
  ),
  mc(
    {
      id: "q-tw-07",
      topic: "time-work",
      difficulty: "hard",
      text: "12 people finish a project in 15 days working 8 hours a day. How many days would 10 people take working 9 hours a day?",
      explanation: "Total work = 12 × 15 × 8 = 1,440 person-hours. Per day, 10 people do 10 × 9 = 90. 1,440 ÷ 90 = 16 days.",
    },
    "16 days",
    ["18 days", "15 days", "20 days"],
  ),

  // ---------- speed, time and distance ----------
  mc({ id: "q-sd-01", topic: "speed-distance", difficulty: "easy", text: "A car covers 270 km in 4.5 hours. What is its average speed?", explanation: "Speed = 270 ÷ 4.5 = 60 km/h." }, "60 km/h", ["54 km/h", "65 km/h", "70 km/h"]),
  mc({ id: "q-sd-02", topic: "speed-distance", difficulty: "easy", text: "What is 72 km/h in metres per second?", explanation: "Multiply by 5/18: 72 × 5 ÷ 18 = 20 m/s." }, "20 m/s", ["25 m/s", "18 m/s", "7.2 m/s"]),
  mc(
    { id: "q-sd-03", topic: "speed-distance", difficulty: "medium", text: "A 240 m long train passes a pole in 12 seconds. What is its speed in km/h?", explanation: "Speed = 240 ÷ 12 = 20 m/s. 20 × 18 ÷ 5 = 72 km/h." },
    "72 km/h",
    ["20 km/h", "60 km/h", "80 km/h"],
  ),
  mc(
    { id: "q-sd-04", topic: "speed-distance", difficulty: "medium", text: "A 150 m long train running at 54 km/h crosses a 300 m long bridge. How long does it take?", explanation: "54 km/h = 15 m/s. It must cover 150 + 300 = 450 m. 450 ÷ 15 = 30 seconds." },
    "30 seconds",
    ["20 seconds", "10 seconds", "25 seconds"],
  ),
  mc(
    { id: "q-sd-05", topic: "speed-distance", difficulty: "medium", text: "Meera drives to a town at 40 km/h and back by the same road at 60 km/h. What is her average speed for the round trip?", explanation: "For equal distances, average speed = 2 × 40 × 60 ÷ (40 + 60) = 4,800 ÷ 100 = 48 km/h." },
    "48 km/h",
    ["50 km/h", "45 km/h", "52 km/h"],
  ),
  mc(
    {
      id: "q-sd-06",
      topic: "speed-distance",
      difficulty: "hard",
      text: "Two trains, 120 m and 180 m long, run in opposite directions at 50 km/h and 58 km/h. How long do they take to pass each other completely?",
      explanation: "Relative speed = 50 + 58 = 108 km/h = 30 m/s. Distance = 120 + 180 = 300 m. Time = 300 ÷ 30 = 10 seconds.",
    },
    "10 seconds",
    ["12 seconds", "15 seconds", "9 seconds"],
  ),
  mc(
    {
      id: "q-sd-07",
      topic: "speed-distance",
      difficulty: "hard",
      text: "A boat goes 30 km downstream in 2 hours and comes back upstream in 3 hours. What is the speed of the stream?",
      explanation: "Downstream speed = 15 km/h, upstream = 10 km/h. Stream speed = (15 − 10) ÷ 2 = 2.5 km/h.",
    },
    "2.5 km/h",
    ["5 km/h", "12.5 km/h", "3 km/h"],
  ),

  // ---------- simple and compound interest ----------
  mc({ id: "q-int-01", topic: "interest", difficulty: "easy", text: "What is the simple interest on ₹5,000 at 8% a year for 3 years?", explanation: "SI = P × R × T ÷ 100 = 5,000 × 8 × 3 ÷ 100 = ₹1,200." }, "₹1,200", ["₹400", "₹1,000", "₹1,300"]),
  mc({ id: "q-int-02", topic: "interest", difficulty: "easy", text: "At 10% simple interest a year, in how many years does a sum double?", explanation: "The interest must equal the principal: P × 10 × T ÷ 100 = P, so T = 10 years." }, "10 years", ["5 years", "8 years", "12 years"]),
  mc(
    { id: "q-int-03", topic: "interest", difficulty: "medium", text: "What is the compound interest on ₹10,000 at 10% a year for 2 years, compounded yearly?", explanation: "Amount = 10,000 × 1.1 × 1.1 = 12,100. Interest = 12,100 − 10,000 = ₹2,100." },
    "₹2,100",
    ["₹2,000", "₹2,200", "₹1,100"],
  ),
  mc(
    { id: "q-int-04", topic: "interest", difficulty: "medium", text: "A sum grows to ₹7,440 in 3 years at 8% simple interest a year. What is the sum?", explanation: "Amount = P × (1 + 0.08 × 3) = 1.24P. P = 7,440 ÷ 1.24 = ₹6,000." },
    "₹6,000",
    ["₹5,800", "₹6,200", "₹5,952"],
  ),
  mc(
    {
      id: "q-int-05",
      topic: "interest",
      difficulty: "medium",
      text: "What is the difference between compound and simple interest on ₹8,000 for 2 years at 5% a year (compounded yearly)?",
      explanation: "For 2 years the difference is P × (R/100)² = 8,000 × 0.05 × 0.05 = ₹20.",
    },
    "₹20",
    ["₹40", "₹10", "₹80"],
  ),
  mc(
    { id: "q-int-06", topic: "interest", difficulty: "hard", text: "A sum becomes ₹13,310 in 3 years at 10% a year, compounded yearly. What is the sum?", explanation: "P × 1.1³ = P × 1.331 = 13,310, so P = ₹10,000." },
    "₹10,000",
    ["₹9,000", "₹10,310", "₹11,000"],
  ),
  mc(
    {
      id: "q-int-07",
      topic: "interest",
      difficulty: "hard",
      text: "What is the interest on ₹12,000 for 1 year at 10% a year, compounded every six months?",
      explanation: "The rate is 5% per half-year for 2 half-years: 12,000 × 1.05² = 12,000 × 1.1025 = 13,230. Interest = ₹1,230.",
    },
    "₹1,230",
    ["₹1,200", "₹1,260", "₹1,215"],
  ),

  // ---------- averages ----------
  mc({ id: "q-avg-01", topic: "averages", difficulty: "easy", text: "What is the average of 12, 15, 21, 24 and 18?", explanation: "Sum = 90. Average = 90 ÷ 5 = 18." }, "18", ["17", "19", "20"]),
  mc({ id: "q-avg-02", topic: "averages", difficulty: "easy", text: "What is the average of the first 10 natural numbers?", explanation: "1 + 2 + … + 10 = 55. Average = 55 ÷ 10 = 5.5." }, "5.5", ["5", "6", "11"]),
  mc(
    { id: "q-avg-03", topic: "averages", difficulty: "medium", text: "The average of 5 numbers is 40. When one number is removed, the average of the rest is 38. Which number was removed?", explanation: "Total of 5 = 200. Total of 4 = 152. Removed number = 200 − 152 = 48." },
    "48",
    ["42", "38", "50"],
  ),
  mc(
    { id: "q-avg-04", topic: "averages", difficulty: "medium", text: "The average age of 30 students is 15. When the teacher's age is added, the average becomes 16. How old is the teacher?", explanation: "31 × 16 = 496 and 30 × 15 = 450. Teacher = 496 − 450 = 46." },
    "46 years",
    ["31 years", "45 years", "40 years"],
  ),
  mc(
    { id: "q-avg-05", topic: "averages", difficulty: "medium", text: "A batter's average after 16 innings is 36. In the 17th innings she scores 87. What is her new average?", explanation: "Total after 16 = 576. New total = 576 + 87 = 663. 663 ÷ 17 = 39." },
    "39",
    ["38", "40", "41"],
  ),
  mc(
    {
      id: "q-avg-06",
      topic: "averages",
      difficulty: "hard",
      text: "The average of 11 results is 50. The average of the first six is 49 and of the last six is 52. What is the sixth result?",
      explanation: "First six total 294, last six total 312, together 606. All 11 total 550. The sixth is counted twice: 606 − 550 = 56.",
    },
    "56",
    ["50", "52", "60"],
  ),
  mc(
    { id: "q-avg-07", topic: "averages", difficulty: "hard", text: "A class has 20 boys with an average of 62 marks and 30 girls with an average of 72. What is the class average?", explanation: "Total = 20 × 62 + 30 × 72 = 1,240 + 2,160 = 3,400. 3,400 ÷ 50 = 68." },
    "68",
    ["67", "70", "66"],
  ),

  // ---------- number series ----------
  mc({ id: "q-ns-01", topic: "number-series", difficulty: "easy", text: "Find the next number: 3, 7, 11, 15, ?", explanation: "Add 4 each time: 15 + 4 = 19." }, "19", ["18", "20", "21"]),
  mc({ id: "q-ns-02", topic: "number-series", difficulty: "easy", text: "Find the next number: 2, 6, 18, 54, ?", explanation: "Multiply by 3 each time: 54 × 3 = 162." }, "162", ["108", "148", "216"]),
  mc({ id: "q-ns-03", topic: "number-series", difficulty: "easy", text: "Find the next number: 1, 4, 9, 16, 25, ?", explanation: "These are squares: 1², 2², 3², 4², 5², so next is 6² = 36." }, "36", ["30", "34", "49"]),
  mc({ id: "q-ns-04", topic: "number-series", difficulty: "medium", text: "Find the next number: 5, 11, 23, 47, ?", explanation: "Each term is double the previous plus 1: 47 × 2 + 1 = 95." }, "95", ["94", "71", "96"]),
  mc({ id: "q-ns-05", topic: "number-series", difficulty: "medium", text: "Find the next number: 2, 3, 5, 8, 13, ?", explanation: "Each term is the sum of the two before it: 8 + 13 = 21." }, "21", ["18", "20", "26"]),
  mc({ id: "q-ns-06", topic: "number-series", difficulty: "hard", text: "Find the next number: 4, 6, 12, 14, 28, 30, ?", explanation: "The steps alternate: +2, ×2, +2, ×2, +2, ×2. Next is 30 × 2 = 60." }, "60", ["32", "56", "62"]),
  mc({ id: "q-ns-07", topic: "number-series", difficulty: "medium", text: "Find the next number: 1, 2, 6, 24, 120, ?", explanation: "Multiply by 2, 3, 4, 5, then 6: 120 × 6 = 720." }, "720", ["240", "600", "840"]),
  mc(
    { id: "q-ns-08", topic: "number-series", difficulty: "hard", text: "Which number does not fit the series? 3, 8, 15, 24, 34, 48", explanation: "The terms are n² − 1: 3, 8, 15, 24, 35, 48. So 34 should be 35." },
    "34",
    ["15", "24", "48"],
  ),

  // ---------- probability ----------
  mc({ id: "q-prob-01", topic: "probability", difficulty: "easy", text: "A fair die is rolled once. What is the probability of getting a number greater than 4?", explanation: "Favourable outcomes are 5 and 6: 2 of 6. 2/6 = 1/3." }, "1/3", ["1/2", "2/3", "1/6"]),
  mc({ id: "q-prob-02", topic: "probability", difficulty: "easy", text: "Two fair coins are tossed. What is the probability of exactly one head?", explanation: "Outcomes: HH, HT, TH, TT. Exactly one head: HT, TH. 2/4 = 1/2." }, "1/2", ["1/4", "3/4", "1/3"]),
  mc({ id: "q-prob-03", topic: "probability", difficulty: "easy", text: "A bag has 5 red and 3 blue balls. One ball is drawn at random. What is the probability that it is blue?", explanation: "3 blue out of 8 balls: 3/8." }, "3/8", ["3/5", "5/8", "1/3"]),
  mc({ id: "q-prob-04", topic: "probability", difficulty: "medium", text: "Two fair dice are thrown. What is the probability that the sum is 7?", explanation: "Pairs with sum 7: (1,6), (2,5), (3,4), (4,3), (5,2), (6,1). 6 of 36 = 1/6." }, "1/6", ["1/12", "7/36", "1/9"]),
  mc(
    { id: "q-prob-05", topic: "probability", difficulty: "medium", text: "One card is drawn from a standard pack of 52. What is the probability that it is a king or a heart?", explanation: "13 hearts + 4 kings − 1 king of hearts counted twice = 16. 16/52 = 4/13." },
    "4/13",
    ["17/52", "1/4", "1/13"],
  ),
  mc(
    { id: "q-prob-06", topic: "probability", difficulty: "hard", text: "A box has 4 red and 6 green pens. Two pens are taken out without replacement. What is the probability that both are red?", explanation: "(4/10) × (3/9) = 12/90 = 2/15." },
    "2/15",
    ["4/25", "1/5", "3/10"],
  ),
  mc({ id: "q-prob-07", topic: "probability", difficulty: "medium", text: "Three fair coins are tossed. What is the probability of getting at least one head?", explanation: "Only TTT has no head: 1/8. So at least one head = 1 − 1/8 = 7/8." }, "7/8", ["1/2", "3/8", "3/4"]),

  // ---------- data interpretation ----------
  mc(
    { id: "q-di-01", topic: "data-interpretation", difficulty: "easy", table: STATIONERY, text: "How many pens were sold from January to May in total?", explanation: "120 + 150 + 90 + 180 + 160 = 700." },
    "700",
    ["680", "720", "500"],
  ),
  mc(
    {
      id: "q-di-02",
      topic: "data-interpretation",
      difficulty: "medium",
      table: STATIONERY,
      text: "In which month was the number of notebooks sold highest compared with pens sold?",
      explanation: "Notebooks ÷ pens: Jan 0.67, Feb 0.60, Mar 1.22, Apr 0.56, May 0.75. March is highest, and the only month with more notebooks than pens.",
    },
    "Mar",
    ["May", "Jan", "Apr"],
  ),
  mc(
    { id: "q-di-03", topic: "data-interpretation", difficulty: "medium", table: STATIONERY, text: "By what percent did notebook sales rise from January to May?", explanation: "(120 − 80) ÷ 80 × 100 = 50%." },
    "50%",
    ["40%", "33.33%", "60%"],
  ),
  mc(
    { id: "q-di-04", topic: "data-interpretation", difficulty: "hard", table: STATIONERY, text: "What were the average monthly sales of pens and notebooks together?", explanation: "Pens total 700 and notebooks 500, so 1,200 over 5 months: 240 a month." },
    "240",
    ["120", "220", "260"],
  ),
  mc(
    {
      id: "q-di-05",
      topic: "data-interpretation",
      difficulty: "medium",
      table: PLACEMENTS,
      text: "Which department had the lowest placement rate?",
      explanation: "Rates: computer science 96/120 = 80%, electronics 75/100 = 75%, mechanical 48/80 = 60%, civil 61/100 = 61%. Mechanical is lowest.",
    },
    "Mechanical",
    ["Civil", "Electronics", "Computer science"],
  ),
  mc(
    { id: "q-di-06", topic: "data-interpretation", difficulty: "medium", table: PLACEMENTS, text: "What percentage of all final-year students were placed?", explanation: "Placed = 96 + 75 + 48 + 61 = 280. Students = 400. 280 ÷ 400 = 70%." },
    "70%",
    ["69%", "72%", "75%"],
  ),
  mc(
    {
      id: "q-di-07",
      topic: "data-interpretation",
      difficulty: "hard",
      table: PLACEMENTS,
      text: "Next year mechanical has the same number of students and 25% more placements. What will its placement rate be?",
      explanation: "48 × 1.25 = 60 placed out of 80 students: 60 ÷ 80 = 75%.",
    },
    "75%",
    ["85%", "65%", "80%"],
  ),
  mc(
    { id: "q-di-08", topic: "data-interpretation", difficulty: "medium", table: COMPANY, text: "In which year was profit (revenue minus expenses) highest?", explanation: "Profit: 2021 = 10, 2022 = 15, 2023 = 9, 2024 = 18. Highest in 2024." },
    "2024",
    ["2022", "2021", "2023"],
  ),
  mc(
    { id: "q-di-09", topic: "data-interpretation", difficulty: "hard", table: COMPANY, text: "In 2022, what was profit as a percentage of revenue?", explanation: "Profit = 50 − 35 = 15. 15 ÷ 50 × 100 = 30%." },
    "30%",
    ["15%", "35%", "42.86%"],
  ),
  fixed(
    {
      id: "q-di-10",
      topic: "data-interpretation",
      difficulty: "easy",
      table: COMPANY,
      text: "By how much did expenses rise from 2021 to 2024?",
      explanation: "42 − 30 = ₹12 lakh.",
    },
    ["₹10 lakh", "₹12 lakh", "₹18 lakh", "₹20 lakh"],
    1,
  ),
];
