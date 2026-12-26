import { useEffect, useRef } from 'react'

// A box that scrolls to its end each time `watch` changes.
export default function Scroll({ watch, ...props }) {
  const box = useRef(null)
  useEffect(() => { box.current.scrollTop = box.current.scrollHeight }, [watch])
  return <div ref={box} {...props} />
}
