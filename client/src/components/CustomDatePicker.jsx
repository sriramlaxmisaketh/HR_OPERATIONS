import { forwardRef } from 'react';
import DatePicker from 'react-datepicker';
import 'react-datepicker/dist/react-datepicker.css';
import './CustomDatePicker.css';

/**
 * CustomDatePicker - A styled date picker with purple theme
 * 
 * Usage:
 * <CustomDatePicker
 *   selected={selectedDate}
 *   onChange={(date) => setSelectedDate(date)}
 *   placeholderText="Select date"
 *   label="Date of Birth"
 *   required
 * />
 */
const CustomDatePicker = forwardRef(({ 
  selected, 
  onChange, 
  placeholderText = "Select date",
  label,
  required = false,
  minDate,
  maxDate,
  dateFormat = "dd/MM/yyyy",
  showMonthDropdown = true,
  showYearDropdown = true,
  dropdownMode = "select",
  disabled = false,
  className = "",
  ...props 
}, ref) => {
  
  // Custom input component for better styling
  const CustomInput = forwardRef(({ value, onClick, placeholder }, inputRef) => (
    <div className="custom-datepicker-input-wrapper" onClick={onClick} ref={inputRef}>
      <input
        type="text"
        value={value}
        readOnly
        placeholder={placeholder}
        className="custom-datepicker-input"
        disabled={disabled}
      />
      <span className="custom-datepicker-icon">
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <rect x="3" y="4" width="18" height="18" rx="2" ry="2"></rect>
          <line x1="16" y1="2" x2="16" y2="6"></line>
          <line x1="8" y1="2" x2="8" y2="6"></line>
          <line x1="3" y1="10" x2="21" y2="10"></line>
        </svg>
      </span>
    </div>
  ));
  
  CustomInput.displayName = 'CustomInput';

  return (
    <div className={`custom-datepicker-container ${className}`}>
      {label && (
        <label className="custom-datepicker-label">
          {label} {required && <span className="required">*</span>}
        </label>
      )}
      <DatePicker
        ref={ref}
        selected={selected}
        onChange={onChange}
        placeholderText={placeholderText}
        dateFormat={dateFormat}
        showMonthDropdown={showMonthDropdown}
        showYearDropdown={showYearDropdown}
        dropdownMode={dropdownMode}
        minDate={minDate}
        maxDate={maxDate}
        disabled={disabled}
        customInput={<CustomInput />}
        calendarClassName="custom-calendar"
        popperClassName="custom-datepicker-popper"
        wrapperClassName="custom-datepicker-wrapper"
        {...props}
      />
    </div>
  );
});

CustomDatePicker.displayName = 'CustomDatePicker';

export default CustomDatePicker;
