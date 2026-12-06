// Utils
import { formatPosition, toChainSlots } from './utils';

const ABGATE = {
  _id: 'abgate', label: 'abGate', brand: 'Antanas', categories: ['Gate'], uri: 'http://hippie.lt/lv2/gate'
};
const DISTORTION = {
  _id: 'rkr-distortion', label: 'Distortion', brand: 'Rakarrack', categories: ['Distortion'], uri: ''
};

describe('toChainSlots', () => {
  it('pairs each pedal with its plugin, in the order of the chain', () => {
    const pedals = [{ id: 'rkr-distortion', isOn: false }, { id: 'abgate', isOn: true }];

    expect(toChainSlots({ pedals, plugins: [ABGATE, DISTORTION] })).toEqual([
      { id: 'rkr-distortion', isOn: false, plugin: DISTORTION },
      { id: 'abgate', isOn: true, plugin: ABGATE }
    ]);
  });

  it('leaves out the pedals whose plugin the API has not given', () => {
    const pedals = [{ id: 'abgate', isOn: true }, { id: 'nope', isOn: true }];

    expect(toChainSlots({ pedals, plugins: [ABGATE] }).map(({ id }) => id)).toEqual(['abgate']);
  });

  it('gives no slot for an empty chain', () => {
    expect(toChainSlots({ pedals: [], plugins: [ABGATE] })).toEqual([]);
  });
});

describe('formatPosition', () => {
  it.each([[0, '01'], [8, '09'], [9, '10'], [99, '100']])('numbers the pedal at index %i as %s', (index, text) => {
    expect(formatPosition(index)).toBe(text);
  });
});
