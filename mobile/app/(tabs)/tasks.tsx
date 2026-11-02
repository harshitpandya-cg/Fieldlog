import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TextInput,
  TouchableOpacity,
  RefreshControl,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Search, MapPin, Calendar, CheckSquare, AlertCircle } from 'lucide-react-native';
import { getOfflineTasks, cacheOfflineTasks } from '../../src/database/sqlite';
import { mobileTasksApi } from '../../src/services/api';
import { useSyncStore } from '../../src/store/syncStore';
import { Task } from '../../src/types';

export default function TasksScreen() {
  const router = useRouter();
  const { isOnline } = useSyncStore();

  const [tasks, setTasks] = useState<Task[]>([]);
  const [search, setSearch] = useState('');
  const [priorityFilter, setPriorityFilter] = useState('all');
  const [refreshing, setRefreshing] = useState(false);

  const loadTasks = async () => {
    try {
      if (isOnline) {
        setRefreshing(true);
        const res = await mobileTasksApi.getMyTasks();
        if (res.data?.success && res.data.tasks) {
          await cacheOfflineTasks(res.data.tasks);
          setTasks(res.data.tasks);
          setRefreshing(false);
          return;
        }
      }
    } catch (err) {
      console.warn('[Tasks] Online fetch failed, loading SQLite cache:', err);
    } finally {
      setRefreshing(false);
    }

    // Offline / fallback to SQLite
    const cached = await getOfflineTasks();
    setTasks(cached);
  };

  useEffect(() => {
    loadTasks();
  }, [isOnline]);

  const filteredTasks = tasks.filter((t) => {
    const matchesSearch =
      !search ||
      t.title.toLowerCase().includes(search.toLowerCase()) ||
      t.location?.address.toLowerCase().includes(search.toLowerCase());

    const matchesPriority = priorityFilter === 'all' || t.priority === priorityFilter;

    return matchesSearch && matchesPriority;
  });

  const getPriorityStyle = (priority: string) => {
    switch (priority) {
      case 'critical':
        return { color: '#ef4444', bg: '#fee2e2' };
      case 'high':
        return { color: '#f97316', bg: '#ffedd5' };
      case 'medium':
        return { color: '#f59e0b', bg: '#fef3c7' };
      default:
        return { color: '#64748b', bg: '#f1f5f9' };
    }
  };

  return (
    <View style={styles.container}>
      {/* Search Input */}
      <View style={styles.searchSection}>
        <View style={styles.searchWrapper}>
          <Search size={16} color="#94a3b8" style={styles.searchIcon} />
          <TextInput
            style={styles.searchInput}
            placeholder="Search by title, location..."
            placeholderTextColor="#94a3b8"
            value={search}
            onChangeText={setSearch}
          />
        </View>

        {/* Priority Filter Chips */}
        <View style={styles.filtersRow}>
          {['all', 'critical', 'high', 'medium', 'low'].map((p) => {
            const active = priorityFilter === p;
            return (
              <TouchableOpacity
                key={p}
                onPress={() => setPriorityFilter(p)}
                style={[styles.filterChip, active && styles.filterChipActive]}
              >
                <Text style={[styles.filterChipText, active && styles.filterChipTextActive]}>
                  {p.charAt(0).toUpperCase() + p.slice(1)}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
      </View>

      {/* Task List */}
      <FlatList
        data={filteredTasks}
        keyExtractor={(item) => item.id || (item as any)._id}
        contentContainerStyle={styles.listContent}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={loadTasks} tintColor="#14b8a6" />
        }
        renderItem={({ item }) => {
          const pStyle = getPriorityStyle(item.priority);
          const isOverdue = new Date(item.deadline) < new Date() && item.status !== 'completed';

          return (
            <TouchableOpacity
              style={styles.card}
              onPress={() => router.push(`/tasks/${item.id || (item as any)._id}`)}
              activeOpacity={0.8}
            >
              <View style={styles.cardHeader}>
                <View style={[styles.priorityBadge, { backgroundColor: pStyle.bg }]}>
                  <Text style={[styles.priorityBadgeText, { color: pStyle.color }]}>
                    {item.priority.toUpperCase()}
                  </Text>
                </View>
                <Text style={styles.statusText}>{item.status.replace('_', ' ')}</Text>
              </View>

              <Text style={styles.cardTitle}>{item.title}</Text>

              <View style={styles.locationRow}>
                <MapPin size={13} color="#94a3b8" style={{ marginTop: 2 }} />
                <Text style={styles.locationText} numberOfLines={2}>
                  {item.location?.address}
                </Text>
              </View>

              <View style={styles.cardFooter}>
                <View style={styles.deadlineRow}>
                  <Calendar size={13} color={isOverdue ? '#ef4444' : '#64748b'} />
                  <Text style={[styles.deadlineText, isOverdue && styles.overdueText]}>
                    Due: {new Date(item.deadline).toLocaleDateString()}
                  </Text>
                </View>
                <Text style={styles.openDetailsLink}>Start Inspection →</Text>
              </View>
            </TouchableOpacity>
          );
        }}
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <CheckSquare size={40} color="#cbd5e1" />
            <Text style={styles.emptyTitle}>No matching inspection tasks</Text>
            <Text style={styles.emptySubtitle}>
              Try clearing your search terms or pull down to sync from the supervisor operations center.
            </Text>
          </View>
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8fafc',
  },
  searchSection: {
    backgroundColor: '#ffffff',
    padding: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#e2e8f0',
  },
  searchWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f1f5f9',
    borderRadius: 10,
    paddingHorizontal: 10,
  },
  searchIcon: {
    marginRight: 6,
  },
  searchInput: {
    flex: 1,
    fontSize: 13,
    color: '#0f172a',
    paddingVertical: 8,
  },
  filtersRow: {
    flexDirection: 'row',
    gap: 6,
    marginTop: 8,
    overflow: 'hidden',
  },
  filterChip: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
    backgroundColor: '#f1f5f9',
  },
  filterChipActive: {
    backgroundColor: '#0d9488',
  },
  filterChipText: {
    fontSize: 11,
    fontWeight: '600',
    color: '#64748b',
  },
  filterChipTextActive: {
    color: '#ffffff',
  },
  listContent: {
    padding: 16,
    paddingBottom: 24,
  },
  card: {
    backgroundColor: '#ffffff',
    borderRadius: 12,
    padding: 14,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 4,
    elevation: 1,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  priorityBadge: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 6,
  },
  priorityBadgeText: {
    fontSize: 9,
    fontWeight: '700',
  },
  statusText: {
    fontSize: 11,
    color: '#64748b',
    textTransform: 'capitalize',
    fontWeight: '500',
  },
  cardTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#0f172a',
    marginBottom: 6,
  },
  locationRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 4,
    marginBottom: 10,
  },
  locationText: {
    fontSize: 12,
    color: '#64748b',
    flex: 1,
  },
  cardFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: '#f1f5f9',
  },
  deadlineRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  deadlineText: {
    fontSize: 11,
    color: '#64748b',
  },
  overdueText: {
    color: '#ef4444',
    fontWeight: '700',
  },
  openDetailsLink: {
    fontSize: 12,
    fontWeight: '700',
    color: '#0d9488',
  },
  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: 32,
    marginTop: 40,
  },
  emptyTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#475569',
    marginTop: 10,
  },
  emptySubtitle: {
    fontSize: 12,
    color: '#94a3b8',
    textAlign: 'center',
    marginTop: 4,
    paddingHorizontal: 20,
  },
});
