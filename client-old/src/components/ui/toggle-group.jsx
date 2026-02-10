import React from "react";

export function ToggleGroup({ value, onValueChange, children, className = "" }) {
  return (
    <div className={`toggle-group ${className}`}>
      {React.Children.map(children, (child) =>
        React.cloneElement(child, {
          isActive: value === child.props.value,
          onSelect: () => onValueChange(child.props.value),
        })
      )}
    </div>
  );
}

export function ToggleGroupItem({ children, isActive, onSelect, className = "" }) {
  return (
    <button
      type="button"
      onClick={onSelect}
      className={`toggle-item ${isActive ? "active" : ""} ${className}`}
    >
      {children}
    </button>
  );
}
