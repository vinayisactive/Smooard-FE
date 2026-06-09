import React, { useRef, useState, useLayoutEffect } from 'react';
import { motion, useMotionValue, useSpring } from 'framer-motion';

interface AnimatedCaretInputProps extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'value'> {
  value: string;
  wrapperClassName?: string;
}

export function AnimatedCaretInput({ value, className, wrapperClassName, style, ...props }: AnimatedCaretInputProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const measureRef = useRef<HTMLSpanElement>(null);
  
  const caretX = useMotionValue(0);
  const caretH = useMotionValue(20);
  
  const springX = useSpring(caretX, { stiffness: 2500, damping: 60, mass: 0.1 });
  
  const [isFocused, setIsFocused] = useState(false);

  const updateCaret = () => {
    if (inputRef.current && measureRef.current) {
      const textToMeasure = value.substring(0, inputRef.current.selectionStart || 0);
      measureRef.current.textContent = textToMeasure + '\u200b';
      const scrollLeft = inputRef.current.scrollLeft;
      caretX.set(measureRef.current.offsetWidth - scrollLeft);
      
      const h = measureRef.current.offsetHeight;
      if (h > 0) {
        caretH.set(h * 0.85);
      }
    }
  };

  useLayoutEffect(() => {
    if (isFocused) {
      updateCaret();
    }
  }, [value, isFocused]);

  const handleSelect = (e: React.SyntheticEvent<HTMLInputElement>) => {
    if (props.onSelect) props.onSelect(e);
    updateCaret();
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (props.onKeyDown) props.onKeyDown(e);
    requestAnimationFrame(updateCaret);
  };

  const handleFocus = (e: React.FocusEvent<HTMLInputElement>) => {
    setIsFocused(true);
    if (props.onFocus) props.onFocus(e);
    requestAnimationFrame(updateCaret);
  };

  const handleBlur = (e: React.FocusEvent<HTMLInputElement>) => {
    setIsFocused(false);
    if (props.onBlur) props.onBlur(e);
  };

  const handleMouseUp = (e: React.MouseEvent<HTMLInputElement>) => {
    if (props.onMouseUp) props.onMouseUp(e);
    updateCaret();
  };

  return (
    <div className={`relative ${wrapperClassName || ''}`} style={style}>
      <span
        ref={measureRef}
        className={`absolute top-0 left-0 invisible whitespace-pre pointer-events-none ${className || ''}`}
        style={{ border: 'none', margin: 0, display: 'inline-block', width: 'auto', minWidth: 0, paddingRight: 0, overflow: 'hidden' }}
      />
      <input
        {...props}
        ref={inputRef}
        value={value}
        className={`${className || ''} caret-transparent`}
        onSelect={handleSelect}
        onKeyDown={handleKeyDown}
        onFocus={handleFocus}
        onBlur={handleBlur}
        onMouseUp={handleMouseUp}
        onScroll={updateCaret}
      />
      {isFocused && (
        <motion.div
          style={{ x: springX, height: caretH }}
          className="absolute top-1/2 -translate-y-1/2 w-[2px] bg-transparent pointer-events-none z-10"
        >
          <motion.div
            animate={{ opacity: [1, 0, 1] }}
            transition={{ repeat: Infinity, duration: 1, ease: "easeInOut" }}
            className="w-full h-full bg-neutral-900 rounded-full"
          />
        </motion.div>
      )}
    </div>
  );
}

