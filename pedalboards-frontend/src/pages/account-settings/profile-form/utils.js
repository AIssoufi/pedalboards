/**
 * Gives the name that the avatar shows the initials of: the display name being typed, or the
 * start of the address while it is blank.
 *
 * @param {Object} params
 * @param {unknown} params.name - Name in the field.
 * @param {unknown} params.email - Address of the member.
 * @returns {string} The name, empty without either.
 * @example
 * readAvatarName({ name: ' Léa Martin ', email: 'lea@example.com' }); // 'Léa Martin'
 * readAvatarName({ name: '', email: 'lea@example.com' }); // 'lea'
 */
export const readAvatarName = ({ name, email }) => {
  const typedName = typeof name === 'string' ? name.trim() : '';
  if (typedName) return typedName;
  return typeof email === 'string' ? email.split('@')[0].trim() : '';
};
