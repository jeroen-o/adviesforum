#!/usr/bin/env node
/*
 * Bouwt regelgeving.json: wet- en regelgeving en normen als gestructureerde data, voor programmeurs en AI-tools
 * (zie mcp/adviesforum-regelgeving en docs/mcp-regelgeving.md). Dit bestand is dezelfde data als op de site, niet een tweede bron:
 *   - fiscale en sociale normen: js/rekentools/normen.js (met bron en controlestatus per onderwerp);
 *   - NHG-grenzen 2026: Voorwaarden & Normen NHG 2026, onderdeel C.2 (zie nhg-check.html en documenten/);
 *   - de wettenlijst van FINrecht.nl (data/finrecht-wetten.json), ook als zoekbron data/wetten-zoek.js.
 * Elk onderwerp heeft een id, waarden, peildatum, controlestatus en bronnen. Geen advies; controleer altijd de bron.
 *
 *   node tools/regelgeving.js           schrijft regelgeving.json
 *   node tools/regelgeving.js --check   controleert of regelgeving.json actueel is
 */
'use strict';
const fs = require('fs');
const path = require('path');
const ROOT = path.join(__dirname, '..');
const UIT = path.join(ROOT, 'regelgeving.json');

const RT = { add() {} };
global.window = { RT };
try { new Function('RT', fs.readFileSync(path.join(ROOT, 'js/rekentools/normen.js'), 'utf8'))(RT); } catch (e) { /* de normen worden vóór RT.add gezet */ }
const N = RT.normen;
if (!N || !N.box1) { console.error('normen.js niet te lezen'); process.exit(1); }

const NAMEN = {
  box1: 'Inkomstenbelasting box 1: schijven en tarieven', ahk: 'Algemene heffingskorting', arbeidskorting: 'Arbeidskorting', iack: 'Inkomensafhankelijke combinatiekorting',
  ouderenkorting: 'Ouderenkorting', aftrekTariefMax: 'Maximaal aftrektarief', bijzondereBeloningMax: 'Bijzondere beloningen (maximum)', eigenWoning: 'Eigenwoningforfait en Hillen',
  ovb: 'Overdrachtsbelasting', box2: 'Box 2', box3: 'Box 3', vpb: 'Vennootschapsbelasting', ondernemer: 'Ondernemersaftrek en MKB-winstvrijstelling', werkgever: 'Werkgeverspremies',
  minimumloon: 'Wettelijk minimumloon', aow: 'AOW-bedragen', bijstand: 'Bijstandsnormen', schenkErf: 'Schenk- en erfbelasting (vrijstellingen en tarieven)', wia: 'WIA (UWV)', ww: 'WW', anw: 'Anw', wlz: 'Wlz-eigen bijdrage',
};
const BRON_NHG = [
  { titel: 'Voorwaarden & Normen NHG 2026, onderdeel C.2', url: 'https://adviesforum.nl/documenten/nhg-voorwaarden-normen-2026.pdf' },
  { titel: 'NHG-check 2026 (Adviesforum)', url: 'https://adviesforum.nl/nhg-check.html' },
];

const onderwerpen = [
  {
    id: 'nhg.grens-2026',
    onderwerp: 'NHG-grens 2026',
    domein: 'hypotheek',
    waarden: { kostengrens: 470000, extraEnergiebesparendeVoorzieningen: 28200, kostengrensMetEnergiebesparendeVoorzieningen: 498200, eenheid: 'euro' },
    ingangsdatum: '2026-01-01',
    status: 'overgenomen uit de Voorwaarden & Normen NHG 2026 (C.2, C.2.2.1, C.2.2.2)',
    bronnen: BRON_NHG,
    toelichting: 'Voor een aankoop (bestaande bouw en nieuwbouw) geldt de kostengrens; leningen boven de grens zijn alleen voor extra energiebesparende voorzieningen tot het genoemde maximum. Controleer de actuele V&N voor de uitwerking.',
  },
  {
    id: 'nhg.financieringslasttabel-beheer-2026',
    onderwerp: 'NHG financieringslasttabel beheer 2026',
    domein: 'hypotheek',
    waarden: { verwijzing: 'data/nhg-beheer-financieringslast-2026.js', gebruik: 'alleen voor de NHG-beheercriteria (beheertoets), niet voor de acceptatietoets' },
    ingangsdatum: '2026-01-01',
    status: 'overgenomen uit bijlage 5 bij de V&N NHG 2026 (versie 2)',
    bronnen: [{ titel: 'NHG-bijlage 5 financieringslasttabel beheer', url: 'https://adviesforum.nl/data/nhg-beheer-financieringslast-2026.js' }],
    toelichting: 'De volledige tabel staat in het genoemde databestand en op de pagina Leennormen 2026.',
  },
];
for (const k of Object.keys(NAMEN)) {
  if (!N[k]) continue;
  onderwerpen.push({
    id: 'fiscaal.' + k,
    onderwerp: NAMEN[k],
    domein: ['wia', 'ww', 'anw', 'aow', 'minimumloon', 'bijstand', 'wlz'].includes(k) ? 'sociale zekerheid' : 'fiscaal',
    waarden: N[k],
    peildatum: N.peildatum,
    status: (N._geverifieerd && N._geverifieerd[k]) || 'niet bevestigd',
    gecontroleerdOp: N._verificatiedatum,
    bronnengroep: 'fiscaal-sociaal',
    toelichting: 'Percentages staan als percentage (35,75 = 35,75%). Bedragen in euro per jaar tenzij anders vermeld.',
  });
}

// Normen 2026 en 2027 uit het normenoverzicht van FINrecht.nl (data/normen-2027.json: per regel de waarde voor 2026 en 2027,
// de status en de bronnen). Status "Voorstel" kan nog wijzigen; "Nog niet bekend" heeft nog geen waarde voor 2027.
const N27 = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/normen-2027.json'), 'utf8'));
const slug = x => x.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60);
const gezien = new Set();
for (const r of N27.normen) {
  let id = 'normen2027.' + slug(r.norm);
  while (gezien.has(id)) id += '-2';
  gezien.add(id);
  onderwerpen.push({
    id,
    onderwerp: r.norm,
    domein: r.groep,
    waarden: { 2026: r['2026'], 2027: r['2027'] },
    peildatum: N27.stand,
    status: r.status,
    bronnen: [...r.bronnen, { titel: N27.titel + ', stand ' + N27.stand, url: N27.bron }],
    toelichting: r.toelichting || undefined,
  });
}

// Belastingplan 2027 uit het overzicht van FINrecht.nl (data/belastingplan-2027.json): per maatregel de waarde voor 2027,
// de status (Vastgesteld, Aangenomen TK, Voorstel, Nog niet definitief, Ongewijzigd) en de bronnen. Nog niet definitief tot
// de Eerste Kamer heeft gestemd en de tekst in het Staatsblad staat.
const BP27 = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/belastingplan-2027.json'), 'utf8'));
for (const r of BP27.maatregelen) {
  let id = 'belastingplan2027.' + slug(r.onderwerp);
  while (gezien.has(id)) id += '-2';
  gezien.add(id);
  onderwerpen.push({
    id,
    onderwerp: r.onderwerp,
    domein: 'Belastingplan 2027: ' + r.groep,
    waarden: { 2027: r['2027'] },
    peildatum: BP27.stand,
    status: r.status,
    bronnen: [...r.bronnen, { titel: BP27.titel + ', stand ' + BP27.stand, url: BP27.bron }],
    toelichting: [r.toelichting, BP27.let_op].filter(Boolean).join(' '),
  });
}

// Belastingplan 2026 uit het overzicht van FINrecht.nl (data/belastingplan-2026.json): de tabellen met tarieven en
// parameters zoals op de site (kolommen en rijen, stand 16 december 2025). Wijzigingen per 2027 staan in het Belastingplan 2027.
const BP26 = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/belastingplan-2026.json'), 'utf8'));
for (const tb of BP26.tabellen) {
  let id = 'belastingplan2026.' + slug(tb.titel || tb.groep);
  while (gezien.has(id)) id += '-2';
  gezien.add(id);
  onderwerpen.push({
    id,
    onderwerp: tb.titel || tb.groep,
    domein: 'Belastingplan 2026: ' + tb.groep.replace(/^[\d.]+\s*/, ''),
    waarden: { kolommen: tb.kolommen, rijen: tb.rijen },
    peildatum: BP26.stand,
    status: 'Vastgesteld (stand ' + BP26.stand + ')',
    bronnen: [{ titel: BP26.titel + ', stand ' + BP26.stand, url: BP26.bron }],
    toelichting: BP26.let_op,
  });
}

// Wettenlijst van FINrecht.nl (data/finrecht-wetten.json): naam, BWBR-code en link naar de wettekst, per rubriek.
const WET = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/finrecht-wetten.json'), 'utf8'));
const WET_ZOEK = [];
for (const w of WET.wetten) {
  let id = 'wet.' + (w.code ? w.code.toLowerCase() : slug(w.naam));
  while (gezien.has(id)) id += '-2';
  gezien.add(id);
  const bronnen = [{ titel: w.code ? 'wetten.overheid.nl (' + w.code + ')' : w.url.replace(/^https?:\/\/(www\.)?/, '').split('/')[0], url: w.url },
    { titel: WET.titel + ', stand ' + WET.stand, url: WET.bron }];
  onderwerpen.push({
    id,
    onderwerp: w.naam,
    domein: 'Wetten: ' + w.groep,
    waarden: w.code ? { bwbr: w.code, url: w.url } : { url: w.url },
    peildatum: WET.stand,
    status: 'Verwijzing',
    bronnen,
    toelichting: 'Verwijzing naar de geldende tekst; lees altijd de actuele versie bij de bron. Wettenlijst volgens ' + WET.titel + '.',
  });
  WET_ZOEK.push([w.groep, w.naam, w.code || '', w.url]);
}
const WET_JS = '/* Wettenlijst voor de zoeker, gegenereerd door tools/regelgeving.js uit data/finrecht-wetten.json. Niet met de hand wijzigen.\n' +
  ' * Formaat per regel: [rubriek, naam, BWBR-code, url]. Bron: ' + WET.bron + ' (stand ' + WET.stand + '). */\n' +
  'window.WETTEN_ZOEK=[\n' + WET_ZOEK.map(r => JSON.stringify(r)).join(',\n') + '\n];\n';
const WET_UIT = path.join(ROOT, 'data/wetten-zoek.js');

const uit = {
  naam: 'Adviesforum regelgeving en normen',
  versie: 1,
  peildatum: N.peildatum,
  gecontroleerdOp: N._verificatiedatum,
  bron: 'https://adviesforum.nl/',
  licentie: 'Gebruik vrij met bronvermelding; controleer altijd de officiële bron en geef geen advies op basis van alleen dit bestand.',
  let_op: 'Gegevens kunnen veranderen; onderwerpen met een status anders dan "bevestigd" of "Vastgesteld" zijn niet volledig gecontroleerd of nog niet definitief ("Voorstel" kan nog wijzigen). Dit bestand is geen advies.',
  bronnengroepen: { 'fiscaal-sociaal': N._bronnen.map(u => ({ titel: u.replace(/^https?:\/\/(www\.)?/, '').split('/')[0], url: u })) },
  onderwerpen,
};
const tekst = JSON.stringify(uit, null, 1) + '\n';
if (process.argv.includes('--check')) {
  const huidig = fs.existsSync(UIT) ? fs.readFileSync(UIT, 'utf8') : '';
  if (huidig !== tekst) { console.error('regelgeving.json is niet actueel. Draai: npm run bijwerken'); process.exit(1); }
  if ((fs.existsSync(WET_UIT) ? fs.readFileSync(WET_UIT, 'utf8') : '') !== WET_JS) { console.error('data/wetten-zoek.js is niet actueel. Draai: npm run bijwerken'); process.exit(1); }
  console.log(`regelgeving.json is actueel (${onderwerpen.length} onderwerpen)`);
} else {
  fs.writeFileSync(UIT, tekst);
  fs.writeFileSync(WET_UIT, WET_JS);
  console.log(`Geschreven: regelgeving.json (${onderwerpen.length} onderwerpen)`);
}
