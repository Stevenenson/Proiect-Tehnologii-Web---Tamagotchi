import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  TICK_MS, applyTime, tick, computeStatus, checkAlerts, applyAction, applyEffect, newPetStats, hourOf, isNight, stageOf, SICK_AFTER,
} from '../src/simulation.js';

const makePet = (over = {}) => ({
  ...newPetStats(), speed: 1, tick_remainder_ms: 0, tick_count: 0, last_update_ms: 0, notified: {}, ...over,
});

test('no ticks before a full game hour', () => {
  const pet = makePet();
  const r = applyTime(pet, TICK_MS - 1);
  assert.equal(r.ticks, 0);
  assert.equal(pet.tick_remainder_ms, TICK_MS - 1);
  assert.equal(pet.water, 7);
});

test('speed multiplies time and remainder carries over', () => {
  const pet = makePet({ speed: 10 });
  assert.equal(applyTime(pet, TICK_MS / 4).ticks, 2); // 2.5 hours
  assert.equal(pet.tick_remainder_ms, TICK_MS / 2);
  assert.equal(applyTime(pet, TICK_MS / 4 + TICK_MS / 20).ticks, 1); // +0.5 hours completes one
});

test('water drops each hour, food every 2nd hour', () => {
  const pet = makePet();
  applyTime(pet, TICK_MS * 4);
  assert.equal(pet.water, 3);
  assert.equal(pet.food, 5);
});

test('auto water bowl refills water by itself, up to 10', () => {
  const pet = makePet({ water: 3 });
  for (let i = 0; i < 4; i++) tick(pet, { autoBowl: true });
  assert.equal(pet.water, 7);
  for (let i = 0; i < 10; i++) tick(pet, { autoBowl: true });
  assert.equal(pet.water, 10);
});

test('low food drains extra energy (relationship)', () => {
  const fed = makePet();
  const starving = makePet({ food: 1 });
  tick(fed);
  tick(starving);
  assert.equal(fed.energy, 9);
  assert.equal(starving.energy, 8);
});

test('age only increases when fed and hydrated', () => {
  const happy = makePet({ food: 10, water: 10 });
  applyTime(happy, TICK_MS * 6);
  assert.equal(happy.age, 1);
  const neglected = makePet({ food: 2, water: 2 });
  applyTime(neglected, TICK_MS * 6);
  assert.equal(neglected.age, 0);
});

test('stats never leave 0..10', () => {
  const pet = makePet();
  applyTime(pet, TICK_MS * 500);
  assert.deepEqual([pet.food, pet.water, pet.energy], [0, 0, 0]);
  assert.equal(computeStatus(pet), 'sick'); // left alone that long, the pet got sick
  applyAction(pet, 'feed');
  applyAction(pet, 'feed');
  applyAction(pet, 'feed');
  applyAction(pet, 'feed');
  assert.equal(pet.food, 10);
});

test('alerts fire once per low stat and re-arm after recovery', () => {
  const pet = makePet({ water: 3 });
  assert.deepEqual(checkAlerts(pet), ['water']);
  assert.deepEqual(checkAlerts(pet), []);
  pet.water = 8;
  checkAlerts(pet);
  pet.water = 2;
  assert.deepEqual(checkAlerts(pet), ['water']);
});

test('sleeping in bed restores energy, faster in a cozy bed', () => {
  const a = makePet({ energy: 2, food: 10, water: 10, asleep: 1 });
  const b = makePet({ energy: 2, food: 10, water: 10, asleep: 1 });
  tick(a);
  tick(b, { cozyBed: true });
  assert.equal(a.energy, 3);
  assert.equal(b.energy, 4);
});

test('pet wakes up by itself when fully rested', () => {
  const pet = makePet({ energy: 8, food: 10, water: 10, asleep: 1 });
  const r = applyTime(pet, TICK_MS * 3);
  assert.equal(r.wokeUp, true);
  assert.equal(pet.asleep, 0);
});

test('a starving pet cannot rest even in bed (relationship)', () => {
  const pet = makePet({ energy: 5, food: 1, water: 10, asleep: 1 });
  tick(pet);
  assert.equal(pet.energy, 4);
});

test('hygiene drops every 3rd hour while awake, a bath fills it up', () => {
  const pet = makePet({ food: 10, water: 10 });
  applyTime(pet, TICK_MS * 6);
  assert.equal(pet.hygiene, 8);
  assert.equal(applyAction(pet, 'bath'), true);
  assert.equal(pet.hygiene, 10);
});

test('neglect makes a pet sick; sick pets do not age; medicine cures', () => {
  const pet = makePet({ hygiene: 1, food: 10, water: 10 });
  for (let i = 0; i < SICK_AFTER; i++) tick(pet, { autoBowl: true });
  assert.equal(pet.sick, 1);
  assert.equal(computeStatus(pet), 'sick');
  const age = pet.age;
  pet.food = 10;
  for (let i = 0; i < 6; i++) tick(pet, { autoBowl: true });
  assert.equal(pet.age, age);
  applyEffect(pet, { cure: 1 });
  assert.equal(pet.sick, 0);
});

test('game clock: starts at 8:00, sleeping at night restores more energy', () => {
  assert.equal(hourOf(0), 8);
  assert.equal(isNight(hourOf(14)), true); // 22:00
  assert.equal(isNight(hourOf(4)), false); // 12:00
  const pet = makePet({ energy: 2, food: 10, water: 10, asleep: 1, tick_count: 13 });
  tick(pet); // tick 14 = 22:00
  assert.equal(pet.energy, 4);
});

test('life stages follow age', () => {
  assert.equal(stageOf(0).id, 'baby');
  assert.equal(stageOf(3).id, 'young');
  assert.equal(stageOf(8).id, 'adult');
});

test('applyTime returns the stats of recent hours for the chart', () => {
  const pet = makePet();
  const r = applyTime(pet, TICK_MS * 3);
  assert.equal(r.history.length, 3);
  assert.deepEqual(r.history.map((h) => h.tick), [1, 2, 3]);
});
