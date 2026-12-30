import { useState, useCallback } from 'react'

const INITIAL_NOTIFICATIONS = [
  {
    id: 'ntf-1',
    type: 'warning',
    title: 'Sample Anomaly Flagged',
    message: 'Unusual CAN bus frame interval recorded in demonstration log (EV-DEMO-01).',
    time: '6 mins ago',
    read: false,
    route: '/cybersecurity',
  },
  {
    id: 'ntf-2',
    type: 'info',
    title: 'SOC Demonstration Update',
    message: 'Sample pack charge reached 78.4% during simulated balanced charging session.',
    time: '24 mins ago',
    read: false,
    route: '/smart-charging',
  },
  {
    id: 'ntf-3',
    type: 'success',
    title: 'Battery Health Snapshot Ready',
    message: 'Illustrative SOH analysis summary refreshed at 93.2% estimated health.',
    time: '1 hr ago',
    read: true,
    route: '/ai-predictions',
  },
  {
    id: 'ntf-4',
    type: 'info',
    title: 'Dataset Integration Pending',
    message: '5 Kaggle dataset schemas documented and awaiting backend ingestion.',
    time: '3 hrs ago',
    read: true,
    route: '/datasets',
  },
]

export function useNotifications() {
  const [notifications, setNotifications] = useState(INITIAL_NOTIFICATIONS)

  const unreadCount = notifications.filter((n) => !n.read).length

  const markAsRead = useCallback((id) => {
    setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, read: true } : n)))
  }, [])

  const markAllAsRead = useCallback(() => {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })))
  }, [])

  const clearAll = useCallback(() => {
    setNotifications([])
  }, [])

  return { notifications, unreadCount, markAsRead, markAllAsRead, clearAll }
}
