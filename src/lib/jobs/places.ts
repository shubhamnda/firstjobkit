import { EMPTY_FILTERS, filtersToParams, matchesFilters, type JobFilters } from "./filter";
import { isEarly, jobTokens } from "./index-format";
import { EARLY_LEVELS, type CompactJob } from "./schema";

/**
 * The places on the home page globe. Each one is also a job search (a country, and usually a city
 * name), so the number on the globe is the number of jobs the link opens.
 * Coordinates: Natural Earth populated places (public domain), rounded to 0.1 degrees.
 */
export interface Place {
  name: string;
  co: string;
  /** search words; "" for a whole country or city state */
  q: string;
  lat: number;
  lon: number;
}

const RAW = `US|New York|40.8|-74|new york
US|San Francisco|37.8|-122.4|san francisco
US|Los Angeles|34|-118.2|los angeles
US|Chicago|41.8|-87.8|chicago
US|Boston|42.3|-71.1|boston
US|Seattle|47.6|-122.3|seattle
US|Austin|30.3|-97.7|austin
US|Dallas|32.8|-96.8|dallas
US|Houston|29.8|-95.3|houston
US|Atlanta|33.8|-84.4|atlanta
US|Denver|39.7|-105|denver
US|Miami|25.8|-80.2|miami
US|Phoenix|33.5|-112.1|phoenix
US|Minneapolis|45|-93.3|minneapolis
US|Philadelphia|40|-75.2|philadelphia
US|San Diego|32.8|-117.2|san diego
CA|Toronto|43.7|-79.4|toronto
CA|Vancouver|49.3|-123.1|vancouver
CA|Montreal|45.5|-73.6|montreal
CA|Calgary|51.1|-114.1|calgary
MX|Mexico|19.4|-99.1|
BR|São Paulo|-23.6|-46.6|sao paulo
AR|Buenos Aires|-34.6|-58.4|buenos aires
CO|Bogotá|4.6|-74.1|bogota
CL|Santiago|-33.4|-70.7|santiago
PE|Lima|-12|-77.1|lima
CR|Costa Rica|9.9|-84.1|
GB|London|51.5|-0.1|london
GB|Manchester|53.5|-2.2|manchester
GB|Birmingham|52.5|-1.9|birmingham
GB|Edinburgh|55.9|-3.2|edinburgh
GB|Bristol|51.4|-2.6|bristol
IE|Dublin|53.3|-6.3|dublin
FR|Paris|48.9|2.3|paris
FR|Lyon|45.8|4.8|lyon
DE|Berlin|52.5|13.4|berlin
DE|Munich|48.1|11.6|munich
DE|Hamburg|53.6|10|hamburg
DE|Frankfurt|50.1|8.7|frankfurt
NL|Amsterdam|52.4|4.9|amsterdam
BE|Brussels|50.8|4.3|brussels
ES|Madrid|40.4|-3.7|madrid
ES|Barcelona|41.4|2.2|barcelona
PT|Lisbon|38.7|-9.1|lisbon
IT|Milan|45.5|9.2|milan
IT|Rome|41.9|12.5|rome
CH|Zurich|47.4|8.5|zurich
AT|Vienna|48.2|16.4|vienna
PL|Warsaw|52.3|21|warsaw
PL|Kraków|50.1|20|krakow
CZ|Prague|50.1|14.5|prague
HU|Budapest|47.5|19.1|budapest
RO|Bucharest|44.4|26.1|bucharest
SE|Stockholm|59.4|18.1|stockholm
DK|Copenhagen|55.7|12.6|copenhagen
NO|Oslo|59.9|10.7|oslo
FI|Helsinki|60.2|24.9|helsinki
GR|Athens|38|23.7|athens
TR|Istanbul|41.1|29|istanbul
IL|Tel Aviv|32.1|34.8|tel aviv
AE|Dubai|25.2|55.3|dubai
AE|Abu Dhabi|24.5|54.4|abu dhabi
SA|Riyadh|24.6|46.8|riyadh
QA|Doha|25.3|51.5|doha
EG|Cairo|30.1|31.2|cairo
NG|Lagos|6.4|3.4|lagos
KE|Nairobi|-1.3|36.8|nairobi
ZA|Johannesburg|-26.2|28|johannesburg
ZA|Cape Town|-33.9|18.4|cape town
MA|Casablanca|33.6|-7.6|casablanca
IN|Bengaluru|13|77.6|bengaluru
IN|Hyderabad|17.4|78.5|hyderabad
IN|Pune|18.5|73.8|pune
IN|Chennai|13.1|80.3|chennai
IN|Mumbai|19|72.9|mumbai
IN|Delhi NCR|28.6|77.2|ncr
IN|Kolkata|22.5|88.3|kolkata
IN|Ahmedabad|23|72.6|ahmedabad
IN|Kochi|10|76.2|kochi
IN|Jaipur|26.9|75.8|jaipur
IN|Indore|22.7|75.9|indore
IN|Coimbatore|11|76.9|coimbatore
IN|Chandigarh|30.7|76.8|chandigarh
IN|Thiruvananthapuram|8.5|76.9|thiruvananthapuram
PK|Karachi|24.9|67|karachi
PK|Lahore|31.6|74.3|lahore
BD|Dhaka|23.7|90.4|dhaka
LK|Colombo|6.9|79.9|colombo
SG|Singapore|1.3|103.9|
MY|Kuala Lumpur|3.2|101.7|kuala lumpur
TH|Bangkok|13.8|100.5|bangkok
VN|Ho Chi Minh City|10.8|106.7|ho chi minh
VN|Hanoi|21|105.8|hanoi
PH|Manila|14.6|121|manila
ID|Jakarta|-6.2|106.8|jakarta
CN|Shanghai|31.2|121.4|shanghai
CN|Beijing|39.9|116.4|beijing
CN|Shenzhen|22.6|114.1|shenzhen
HK|Hong Kong|22.3|114.2|
TW|Taipei|25|121.6|taipei
KR|Seoul|37.6|127|seoul
JP|Tokyo|35.7|139.7|tokyo
JP|Osaka|34.8|135.5|osaka
AU|Sydney|-33.9|151.2|sydney
AU|Melbourne|-37.8|145|melbourne
AU|Brisbane|-27.5|153|brisbane
AU|Perth|-32|115.8|perth
NZ|Auckland|-36.8|174.8|auckland`;

export const PLACES: Place[] = RAW.split("\n").map((r) => {
  const [co, name, lat, lon, q] = r.split("|");
  return { co, name, lat: Number(lat), lon: Number(lon), q };
});

/** What the globe gets for each place: [name, lat, lon, all jobs, early-career jobs, search query string]. */
export type PlaceCount = [name: string, lat: number, lon: number, all: number, early: number, params: string];

const filters = (p: Place): JobFilters => ({ ...EMPTY_FILTERS, co: p.co, q: p.q });
/** Added to a place's link when only early-career jobs are shown. */
export const EARLY_PARAM = `&lv=${encodeURIComponent(EARLY_LEVELS.join(","))}`;

/** Jobs at each place, most first; places with too few to be worth a visit are left out. */
export function countPlaces(jobs: CompactJob[], today: string, min = 5): PlaceCount[] {
  const byCountry = new Map<string, { p: Place; f: JobFilters; all: number; early: number }[]>();
  for (const p of PLACES) byCountry.set(p.co, [...(byCountry.get(p.co) ?? []), { p, f: filters(p), all: 0, early: 0 }]);
  for (const j of jobs) {
    let toks: string[] | undefined;
    for (const c of j.co) {
      for (const x of byCountry.get(c) ?? []) {
        if (x.p.q && !matchesFilters(j, x.f, today, (toks ??= jobTokens(j)))) continue;
        x.all++;
        if (isEarly(j.lv)) x.early++;
      }
    }
  }
  return [...byCountry.values()]
    .flat()
    .filter((x) => x.all >= min)
    .sort((a, b) => b.all - a.all)
    .map(({ p, f, all, early }) => [p.name, p.lat, p.lon, all, early, filtersToParams(f).toString()]);
}
