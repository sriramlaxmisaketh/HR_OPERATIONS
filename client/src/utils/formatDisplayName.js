/**
 * Format Display Name Utility
 * 
 * Combines salutation, name, and surname to create a full display name
 * Uses the format: "{Salutation} {First Name} {Surname}"
 * 
 * @param {Object} profile - The user profile object
 * @param {string} fallback - Fallback value if no name parts are found
 * @returns {string} The formatted display name
 */
export const formatDisplayName = (profile, fallback = 'User') => {
  if (!profile) return fallback;

  // Try to get name parts from basicInfo (preferred)
  const basicInfo = profile.basicInfo || {};
  const salutation = basicInfo.salutation || '';
  const firstName = basicInfo.name || '';
  const surname = basicInfo.surname || '';

  // Combine the parts in order: salutation + surname + firstName
  const parts = [salutation, surname, firstName].filter(part => part && part.trim());
  
  if (parts.length > 0) {
    return parts.join(' ');
  }

  // Fallback to personalInfo.fullName (legacy field)
  if (profile.personalInfo?.fullName) {
    return profile.personalInfo.fullName;
  }

  // Ultimate fallback
  return fallback;
};

/**
 * Get initials from profile for avatar display
 * 
 * @param {Object} profile - The user profile object
 * @param {string} fallbackChar - Fallback character if no name found
 * @returns {string} The initial character(s)
 */
export const getProfileInitials = (profile, fallbackChar = '?') => {
  if (!profile) return fallbackChar;

  // Try basicInfo.name first
  const name = profile.basicInfo?.name || profile.personalInfo?.fullName || '';
  if (name) {
    return name.charAt(0).toUpperCase();
  }

  return fallbackChar;
};

export default formatDisplayName;
