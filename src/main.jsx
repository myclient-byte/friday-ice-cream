import '@fontsource/barlow/latin-400.css'
import '@fontsource/barlow/latin-500.css'
import '@fontsource/barlow/latin-600.css'
import '@fontsource/barlow/latin-ext-400.css'
import '@fontsource/patrick-hand-sc/latin-400.css'
import '@fontsource/nunito-sans/latin-800.css'
import './styles.css'
import React from 'react'
import { createRoot } from 'react-dom/client'
import App from './App.jsx'
import { SHOP } from './data.js'

// if anything breaks, visitors still get the address, hours and phone number
class Guard extends React.Component {
  state = { bad: false }
  static getDerivedStateFromError() { return { bad: true } }
  componentDidCatch(e) { console.error(e) }
  render() { return this.state.bad ? <div className="oops"><h1>Friday Ice Cream</h1><p>{SHOP.address.join(', ')}</p><p>Tuesday to Sunday, 12:30 pm to 11:30 pm</p><p><a href={SHOP.tel}>{SHOP.phone}</a></p><button className="btn white" onClick={() => location.reload()}>Load the page again</button></div> : this.props.children }
}
createRoot(document.getElementById('root')).render(<Guard><App /></Guard>)
