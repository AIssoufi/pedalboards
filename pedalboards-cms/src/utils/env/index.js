/**
 * Reads a `VITE_` variable of the environment files, without its line breaks.
 *
 * @param {string} envVarName - Name of the variable without its prefix, in any case.
 * @returns {string|undefined} The value, or undefined when the variable is not set.
 * @throws {TypeError} When the name is not a text.
 * @example
 * get('core_service'); // 'http://localhost:8080', from VITE_CORE_SERVICE
 */
const get = envVarName => {
  if (typeof envVarName !== 'string') throw new TypeError('envVarName must be a string.');

  const value = import.meta.env[`VITE_${envVarName.toUpperCase()}`];

  return value && value.replace(/(\r\n|\n|\r)/gm, '');
};

export {
  get
};
