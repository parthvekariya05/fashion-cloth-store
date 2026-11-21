import { useEffect } from 'react';
import { animate, motion, useMotionValue, useTransform } from 'motion/react';
import { formatPrice } from '../../lib/format';

// A price that counts up or down to its new value
export default function AnimatedNumber({ value, format = formatPrice }) {
  const motionValue = useMotionValue(value);
  const text = useTransform(motionValue, (v) => format(v));

  useEffect(() => {
    const controls = animate(motionValue, value, { duration: 0.6, ease: 'easeOut' });
    return () => controls.stop();
  }, [motionValue, value]);

  return <motion.span>{text}</motion.span>;
}
