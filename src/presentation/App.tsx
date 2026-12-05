import { HashRouter, Navigate, Route, Routes } from 'react-router-dom'
import { Toasts } from './components/Toasts'
import { CharacterList } from './screens/CharacterList'
import { SheetLayout } from './screens/SheetLayout'
import { SummaryTab } from './screens/tabs/SummaryTab'
import { SpellsTab } from './screens/tabs/SpellsTab'
import { ActionsTab } from './screens/tabs/ActionsTab'
import { FeaturesTab } from './screens/tabs/FeaturesTab'
import { MoreTab } from './screens/tabs/MoreTab'
import { CharacterEditor } from './screens/CharacterEditor'
import { LibraryScreen } from './screens/LibraryScreen'
import { SettingsScreen } from './screens/SettingsScreen'

export function App() {
  return (
    <HashRouter>
      <Routes>
        <Route path="/" element={<CharacterList />} />
        <Route path="/biblioteca" element={<LibraryScreen />} />
        <Route path="/ajustes" element={<SettingsScreen />} />
        <Route path="/p/:id/editar" element={<CharacterEditor />} />
        <Route path="/p/:id" element={<SheetLayout />}>
          <Route index element={<Navigate to="resumen" replace />} />
          <Route path="resumen" element={<SummaryTab />} />
          <Route path="hechizos" element={<SpellsTab />} />
          <Route path="acciones" element={<ActionsTab />} />
          <Route path="habilidades" element={<FeaturesTab />} />
          <Route path="mas" element={<MoreTab />} />
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
      <Toasts />
    </HashRouter>
  )
}
