// Constants
import {
  DEFAULT_BOUNDS,
  FINEST_STEP_EXPONENT,
  KNOB_TURN_PROPERTY,
  MAX_SELECTOR_SPAN,
  MIN_POSITION_COUNT,
  PORT_NUMBER_PRECISION,
  RANGE_NUMBER_FORMAT,
  STEP_TOLERANCE,
  UNNAMED_CONTROL_PREFIX
} from './constants';

// Utils
import { isNonBlankText } from '../../../utils/text';

/**
 * Control of a plugin, built from one of its control ports: bounds in order, a default between
 * them and the step of its slider.
 *
 * @typedef {Object} Control
 * @property {string} key - Key of the control in its list, its position.
 * @property {string} name - Name of the control.
 * @property {number} min - Lowest value.
 * @property {number} max - Highest value, above `min`.
 * @property {number} defaultValue - Value when the plugin loads, between `min` and `max`.
 * @property {number} step - Step of the slider.
 */

/**
 * Reads a number of a control port, rounded to the precision of the API.
 *
 * @param {unknown} value - Field of the port, such as its lowest value.
 * @returns {number|null} The rounded number, `0` for `-0`, or null when it is not a finite number.
 */
const toPortNumber = (value) => {
  if (typeof value !== 'number' || !Number.isFinite(value)) return null;

  return Math.round(value * PORT_NUMBER_PRECISION) / PORT_NUMBER_PRECISION + 0;
};

/**
 * Builds the bounds of a control from its port, in order. A missing bound is set from the other
 * one, both missing give 0 to 1, and equal bounds widen by 1, so that the slider always moves.
 *
 * @param {Object} [port] - Control port of the API.
 * @param {unknown} [port.min] - Lowest value.
 * @param {unknown} [port.max] - Highest value.
 * @returns {{ min: number, max: number }} The bounds, `min` below `max`.
 * @example
 * toBounds({ min: 1, max: 0 }); // { min: 0, max: 1 }
 * toBounds({ max: 100 }); // { min: 0, max: 100 }
 */
const toBounds = ({ min, max } = {}) => {
  const low = toPortNumber(min);
  const high = toPortNumber(max);

  if (low === null && high === null) return DEFAULT_BOUNDS;
  if (low === null) return { min: high > 0 ? 0 : high - 1, max: high };
  if (high === null) return { min: low, max: low < 1 ? 1 : low + 1 };
  if (low === high) return { min: low, max: low + 1 };

  return { min: Math.min(low, high), max: Math.max(low, high) };
};

/**
 * Keeps a value between two bounds.
 *
 * @param {Object} params
 * @param {number} params.value - Value to keep.
 * @param {number} params.min - Lowest value.
 * @param {number} params.max - Highest value.
 * @returns {number} The value, or the bound it passes.
 */
const clamp = ({ value, min, max }) => Math.min(Math.max(value, min), max);

/**
 * Tells whether a distance from the lowest value falls on a step of a slider.
 *
 * @param {Object} params
 * @param {number} params.value - Distance from the lowest value.
 * @param {number} params.step - Step of the slider.
 * @returns {boolean} True when the distance is a whole number of steps.
 */
const isOnStep = ({ value, step }) => {
  const stepCount = value / step;

  return Math.abs(stepCount - Math.round(stepCount)) < STEP_TOLERANCE;
};

/**
 * Picks the step of the slider of a control. Whole bounds and default over a span of at most
 * MAX_SELECTOR_SPAN make a switch or a selector, moved by 1. Any other control is continuous: its
 * step is the largest power of ten that gives at least MIN_POSITION_COUNT positions and keeps the
 * default and the highest value on a step, down to 0.01.
 *
 * @param {Object} params
 * @param {number} params.min - Lowest value.
 * @param {number} params.max - Highest value, above `min`.
 * @param {number} params.defaultValue - Default, between the bounds.
 * @returns {number} The step.
 * @example
 * pickStep({ min: 0, max: 1, defaultValue: 0 }); // 1, a switch
 * pickStep({ min: 0, max: 1, defaultValue: 0.27 }); // 0.01
 * pickStep({ min: 20, max: 3400, defaultValue: 2500 }); // 10
 */
const pickStep = ({ min, max, defaultValue }) => {
  const span = max - min;
  const isWholeRange = [min, max, defaultValue].every(Number.isInteger);
  if (isWholeRange && span <= MAX_SELECTOR_SPAN) return 1;

  const toStep = exponent => Number(`1e${exponent}`);
  const fitsStep = step => isOnStep({ value: span, step }) && isOnStep({ value: defaultValue - min, step });
  let exponent = Math.max(Math.floor(Math.log10(span / MIN_POSITION_COUNT)), FINEST_STEP_EXPONENT);

  while (exponent > FINEST_STEP_EXPONENT && !fitsStep(toStep(exponent))) exponent -= 1;

  return toStep(exponent);
};

/**
 * Builds the control of a port of the API.
 *
 * @param {Object} params
 * @param {Object} params.port - Control port of the API, whose fields may be missing.
 * @param {number} params.index - Position of the port in the list, from 0.
 * @returns {Control} The control.
 */
const toControl = ({ port, index }) => {
  const { min, max } = toBounds(port);
  const portDefault = toPortNumber(port.default);
  const defaultValue = portDefault === null ? min : clamp({ value: portDefault, min, max });

  return {
    key: String(index),
    name: isNonBlankText(port.name) ? port.name.trim() : `${UNNAMED_CONTROL_PREFIX} ${index + 1}`,
    min,
    max,
    defaultValue,
    step: pickStep({ min, max, defaultValue })
  };
};

/**
 * Tells whether an entry of the control ports of the API can make a control.
 *
 * @param {unknown} port - Entry of the control ports.
 * @returns {boolean} True for an object, which may still miss some of its fields.
 */
const isControlPort = port => typeof port === 'object' && port !== null && !Array.isArray(port);

/**
 * Builds the controls of a plugin from its control ports, skipping the entries that are not
 * objects.
 *
 * @param {unknown} controlPorts - Control ports of the API.
 * @returns {Array<Control>} The controls, in the order of the ports.
 */
const toControls = (controlPorts) => {
  if (!Array.isArray(controlPorts)) return [];

  return controlPorts.filter(isControlPort).map((port, index) => toControl({ port, index }));
};

/**
 * Gives the default value of each control, in their order.
 *
 * @param {Array<Control>} controls - Controls of the plugin.
 * @returns {Array<number>} The default values.
 */
const toDefaultValues = controls => controls.map(control => control.defaultValue);

/**
 * Writes the value of a control with as many decimals as its step.
 *
 * @param {Object} params
 * @param {number} params.value - Value of the control.
 * @param {number} params.step - Step of its slider.
 * @returns {string} The value, such as `0.27` for a step of 0.01, or `2500` for a step of 10.
 */
const formatControlValue = ({ value, step }) => {
  const decimalCount = Math.max(0, -Math.floor(Math.log10(step)));

  return (value + 0).toFixed(decimalCount);
};

/**
 * Writes the bounds and the default of a control, as the API gives no unit.
 *
 * @param {Pick<Control, 'min' | 'max' | 'defaultValue'>} control - Control of the plugin.
 * @returns {string} The range, such as `0 to 1, default 0.27`.
 */
const buildRangeText = ({ min, max, defaultValue }) => {
  const format = value => RANGE_NUMBER_FORMAT.format(value);

  return `${format(min)} to ${format(max)}, default ${format(defaultValue)}`;
};

/**
 * Builds the style of the knob of a control: how far it is turned, from 0 at its lowest value to
 * 1 at its highest, which its stylesheet turns into an angle.
 *
 * @param {Object} params
 * @param {number} params.value - Value of the control.
 * @param {number} params.min - Lowest value.
 * @param {number} params.max - Highest value, above `min`.
 * @returns {Object} The style, holding KNOB_TURN_PROPERTY.
 */
const toKnobStyle = ({ value, min, max }) => ({
  [KNOB_TURN_PROPERTY]: clamp({ value: (value - min) / (max - min), min: 0, max: 1 })
});

/**
 * Reads the value of a slider.
 *
 * @param {Object} params
 * @param {unknown} params.text - Value of the slider, a text.
 * @param {number} params.fallback - Value kept when the text is not a finite number.
 * @returns {number} The value.
 */
const readSliderValue = ({ text, fallback }) => {
  const value = Number(text);

  return typeof text === 'string' && text.trim() !== '' && Number.isFinite(value) ? value : fallback;
};

export {
  buildRangeText,
  formatControlValue,
  pickStep,
  readSliderValue,
  toBounds,
  toControls,
  toDefaultValues,
  toKnobStyle
};
