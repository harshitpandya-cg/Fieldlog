import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  ScrollView,
  TouchableOpacity,
  TextInput,
  RefreshControl,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Search, MapPin, Calendar, CheckSquare } from 'lucide-react-native';
import { getOfflineTasks, cacheOfflineTasks } from '../../constants/sqlite';
import { mobileTasksApi, supervisorApi } from '../../constants/api';
import { useSyncStore } from '../../hooks/useSync';
import { useAuthStore } from '../../hooks/useAuth';

export default function TasksScreen() {
  const router = useRouter();
  const { isOnline } = useSyncStore();
  const { user } = useAuthStore();

  const [tasks, setTasks] = useState([]);
  const [search, setSearch] = useState('');
  const [priorityFilter, setPriorityFilter] = useState('all');
  const [refreshing, setRefreshing] = useState(false);

  const loadTasks = async () => {
    try {
      setRefreshing(true);
      if (isOnline) {
        try {
          const res = user?.role === 'supervisor'
            ? await supervisorApi.getAllTasks()
            : await mobileTasksApi.getMyTasks();
          if (res?.data?.tasks) {
            setTasks(res.data.tasks);
            await cacheOfflineTasks(res.data.tasks);
            return;
          }
        } catch (apiErr) {
          console.warn('[TasksScreen] API fetch failed, loading SQLite cache:', apiErr?.message || apiErr);
        }
      }

      // Offline SQLite fallback
      const cached = await getOfflineTasks();
      setTasks(cached || []);
    } catch (err) {
      console.warn('[TasksScreen] Failed to load offline tasks:', err);
    } finally {
      setRefreshing(false);
    }
  };

  useEffect(() => {
    loadTasks();
  }, [isOnline]);

  const filteredTasks = tasks.filter((t) => {
    const matchesSearch =
      !search ||
      t.title?.toLowerCase().includes(search.toLowerCase()) ||
      t.location?.address?.toLowerCase().includes(search.toLowerCase());

    const matchesPriority = priorityFilter === 'all' || t.priority === priorityFilter;

    return matchesSearch && matchesPriority;
  });

  const getPriorityStyle = (priority) => {
    switch (priority) {
      case 'critical':
        return { color: '#b91c1c', bg: '#fee2e2' };
      case 'high':
        return { color: '#c2410c', bg: '#ffedd5' };
      case 'medium':
        return { color: '#b45309', bg: '#fef3c7' };
      default:
        return { color: '#334155', bg: '#f1f5f9' };
    }
  };

  return (
    <View style={styles.container}>
      {/* Search Input & Priority Filters */}
      <View style={styles.searchSection}>
        <View style={styles.searchWrapper}>
          <Search size={18} color="#64748b" style={styles.searchIcon} />
          <TextInput
            style={styles.searchInput}
            placeholder="Search by title, location..."
            placeholderTextColor="#64748b"
            value={search}
            onChangeText={setSearch}
            accessible={true}
            accessibilityRole="search"
            accessibilityLabel="Search inspection tasks by title or location"
            accessibilityHint="Filters the task list in real time"
          />
        </View>

        {/* Priority Filter Chips */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.filtersScrollContent}
          style={styles.filtersScrollView}
          accessible={true}
          accessibilityRole="tablist"
        >
          {['all', 'critical', 'high', 'medium', 'low'].map((p) => {
            const active = priorityFilter === p;
            return (
              <TouchableOpacity
                key={p}
                onPress={() => setPriorityFilter(p)}
                style={[styles.filterChip, active && styles.filterChipActive]}
                accessible={true}
                accessibilityRole="tab"
                accessibilityLabel={`Filter priority: ${p}`}
                accessibilityState={{ selected: active }}
                accessibilityHint={`Shows only ${p} priority tasks`}
                activeOpacity={0.8}
              >
                <Text style={[styles.filterChipText, active && styles.filterChipTextActive]} numberOfLines={1}>
                  {p.charAt(0).toUpperCase() + p.slice(1)}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>

      {/* Task List */}
      <FlatList
        data={filteredTasks}
        keyExtractor={(item) => item.id || item._id}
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
              onPress={() => router.push(`/tasks/${item.id || item._id}`)}
              activeOpacity={0.8}
              accessible={true}
              accessibilityRole="button"
              accessibilityLabel={`Inspection Task: ${item.title}, Priority: ${item.priority}, Status: ${item.status}, Location: ${item.location?.address || 'Site'}, Deadline: ${new Date(item.deadline).toLocaleDateString()}`}
              accessibilityHint="Double tap to open task details and begin checklist inspection"
            >
              <View style={styles.cardHeader}>
                <View style={[styles.priorityBadge, { backgroundColor: pStyle.bg }]}>
                  <Text style={[styles.priorityBadgeText, { color: pStyle.color }]}>
                    {item.priority?.toUpperCase()} PRIORITY
                  </Text>
                </View>
                <Text style={styles.statusText}>{item.status?.replace('_', ' ')}</Text>
              </View>

              <Text style={styles.cardTitle}>{item.title}</Text>

              <View style={styles.locationRow}>
                <MapPin size={14} color="#64748b" style={{ marginTop: 2 }} />
                <Text style={styles.locationText} numberOfLines={2}>
                  {item.location?.address}
                </Text>
              </View>

              <View style={styles.cardFooter}>
                <View style={styles.deadlineRow}>
                  <Calendar size={14} color={isOverdue ? '#dc2626' : '#475569'} />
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
          <View style={styles.emptyContainer} accessible={true} accessibilityLabel="No matching inspection tasks">
            <CheckSquare size={44} color="#94a3b8" />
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
    padding: 14,
    borderBottomWidth: 1,
    borderBottomColor: '#e2e8f0',
  },
  searchWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f8fafc',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#cbd5e1',
    paddingHorizontal: 12,
    minHeight: 46,
  },
  searchIcon: {
    marginRight: 8,
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
    color: '#0f172a',
    paddingVertical: 10,
  },
  filtersRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 10,
  },
  filtersScrollView: {
    marginTop: 10,
  },
  filtersScrollContent: {
    flexDirection: 'row',
    gap: 8,
    paddingVertical: 2,
    paddingRight: 10,
  },
  filterChip: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
    backgroundColor: '#f1f5f9',
    minHeight: 42,
    justifyContent: 'center',
    alignItems: 'center',
  },
  filterChipActive: {
    backgroundColor: '#0d9488',
  },
  filterChipText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#475569',
  },
  filterChipTextActive: {
    color: '#ffffff',
  },
  listContent: {
    padding: 16,
    paddingBottom: 90,
  },
  card: {
    backgroundColor: '#ffffff',
    borderRadius: 14,
    padding: 16,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    marginBottom: 14,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 3,
    elevation: 2,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  priorityBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  priorityBadgeText: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.3,
  },
  statusText: {
    fontSize: 12,
    color: '#475569',
    textTransform: 'capitalize',
    fontWeight: '700',
  },
  cardTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: '#0f172a',
    lineHeight: 20,
    marginBottom: 6,
  },
  locationRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 5,
    marginBottom: 12,
  },
  locationText: {
    fontSize: 12,
    color: '#475569',
    flex: 1,
    lineHeight: 16,
  },
  cardFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: '#f1f5f9',
    minHeight: 38,
  },
  deadlineRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  deadlineText: {
    fontSize: 12,
    color: '#475569',
    fontWeight: '500',
  },
  overdueText: {
    color: '#dc2626',
    fontWeight: '800',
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
    fontSize: 15,
    fontWeight: '700',
    color: '#334155',
    marginTop: 10,
  },
  emptySubtitle: {
    fontSize: 12,
    color: '#64748b',
    textAlign: 'center',
    marginTop: 4,
    paddingHorizontal: 20,
    lineHeight: 16,
  },
});
