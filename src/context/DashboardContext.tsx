'use client';

import React, { createContext, useCallback, useContext, useRef, useState, useMemo } from 'react';
import { Item, ItemSummary, Collection, ItemType } from '@/types/dashboard';
import { toItemSummary } from '@/lib/utils';
import { fetchItemDetail } from '@/lib/item-api';
import { usePathname, useRouter, useParams, useSearchParams } from 'next/navigation';

export const pluralToSingularType = (plural: string): string => {
  const mapping: Record<string, string> = {
    snippets: 'snippet',
    prompts: 'prompt',
    commands: 'command',
    notes: 'note',
    links: 'link',
    files: 'file',
    images: 'image',
    snippet: 'snippet',
    prompt: 'prompt',
    command: 'command',
    note: 'note',
    link: 'link',
    file: 'file',
    image: 'image',
  };
  return mapping[plural.toLowerCase()] || plural.toLowerCase();
};

export const singularToPluralType = (singular: string): string => {
  const mapping: Record<string, string> = {
    snippet: 'snippets',
    prompt: 'prompts',
    command: 'commands',
    note: 'notes',
    link: 'links',
    file: 'files',
    image: 'images',
  };
  return mapping[singular.toLowerCase()] || `${singular}s`;
};

interface ActiveFilter {
  type: 'all' | 'favorites' | 'type' | 'collection' | 'pinned' | 'collections' | 'items' | 'favorite_collections' | 'favorite_items';
  value?: string;
  from?: string;
}

export interface ConfirmDialogState {
  isOpen: boolean;
  title: string;
  message: string;
  confirmText?: string;
  cancelText?: string;
  isDestructive?: boolean;
  verificationText?: string;
  onConfirm: () => void;
}

interface DashboardContextType {
  items: ItemSummary[];
  setItems: React.Dispatch<React.SetStateAction<ItemSummary[]>>;

  // Full item details loaded on demand (drawer, card copy) or created / edited locally
  itemDetails: Record<string, Item>;
  cacheItemDetail: (item: Item) => void;
  loadItemDetail: (id: string) => Promise<Item>;
  collections: Collection[];
  setCollections: React.Dispatch<React.SetStateAction<Collection[]>>;
  itemTypes: ItemType[];
  setItemTypes: React.Dispatch<React.SetStateAction<ItemType[]>>;
  
  activeFilter: ActiveFilter;
  setActiveFilter: (filter: ActiveFilter) => void;
  
  searchQuery: string;
  setSearchQuery: (query: string) => void;
  
  selectedItem: ItemSummary | null;
  setSelectedItem: (item: ItemSummary | null) => void;
  isDrawerOpen: boolean;
  setIsDrawerOpen: (open: boolean) => void;
  
  selectedCollection: Collection | null;
  setSelectedCollection: (col: Collection | null) => void;
  isCollectionModalOpen: boolean;
  setIsCollectionModalOpen: (open: boolean) => void;
  
  isCollapsed: boolean;
  setIsCollapsed: (collapsed: boolean) => void;
  
  mobileOpen: boolean;
  setMobileOpen: (open: boolean) => void;
  
  proMode: boolean;
  setProMode: (pro: boolean) => void;

  // Confirm dialog state
  confirmDialog: ConfirmDialogState | null;
  showConfirm: (config: Omit<ConfirmDialogState, 'isOpen'>) => void;
  closeConfirm: () => void;
  
  // Handlers
  handleToggleItemFavorite: (id: string, e: React.MouseEvent) => void;
  handleToggleItemPin: (id: string, e: React.MouseEvent) => void;
  handleToggleCollectionFavorite: (id: string, e: React.MouseEvent) => void;
  handleOpenNewItemDrawer: () => void;
  handleOpenItemDetailDrawer: (item: ItemSummary) => void;
  handleSaveItem: (savedItem: Item, callback?: () => void) => void;
  handleDeleteItem: (id: string, callback?: () => void) => void;
  handleOpenNewCollectionModal: () => void;
  handleSaveCollection: (savedCol: Collection, callback?: () => void) => void;
  handleSelectCollectionCard: (id: string) => void;
  
  filteredItems: ItemSummary[];
  filteredCollections: Collection[];
}

const DashboardContext = createContext<DashboardContextType | undefined>(undefined);

export const DashboardProvider: React.FC<{ 
  children: React.ReactNode; 
  initialCollections?: Collection[]; 
  initialItems?: ItemSummary[];
  initialItemTypes?: ItemType[];
}> = ({ 
  children,
  initialCollections = [],
  initialItems = [],
  initialItemTypes = []
}) => {
  const pathname = usePathname();
  const router = useRouter();
  const params = useParams();
  const searchParams = useSearchParams();

  // App dataset states
  const [items, setItems] = useState<ItemSummary[]>(initialItems);

  const [itemDetails, setItemDetails] = useState<Record<string, Item>>({});
  // Mirror for async readers (loadItemDetail) so they never see a stale closure
  const itemDetailsRef = useRef(itemDetails);

  const cacheItemDetail = useCallback((item: Item) => {
    itemDetailsRef.current = { ...itemDetailsRef.current, [item.id]: item };
    setItemDetails(itemDetailsRef.current);
  }, []);

  const dropItemDetail = (id: string) => {
    const next = { ...itemDetailsRef.current };
    delete next[id];
    itemDetailsRef.current = next;
    setItemDetails(next);
  };

  const loadItemDetail = useCallback(async (id: string) => {
    const cached = itemDetailsRef.current[id];
    if (cached) return cached;
    const item = await fetchItemDetail(id);
    cacheItemDetail(item);
    return item;
  }, [cacheItemDetail]);
  const [collections, setCollections] = useState<Collection[]>(initialCollections);
  const [itemTypes, setItemTypes] = useState<ItemType[]>(initialItemTypes);

  // Filters state - derived directly from URL parameters to avoid cascading renders
  const activeFilter = useMemo<ActiveFilter>(() => {
    if (pathname === '/collections') {
      return { type: 'collections' };
    }
    if (pathname.startsWith('/items/')) {
      const typeParam = params?.type as string;
      if (typeParam) {
        return { type: 'type', value: pluralToSingularType(typeParam) };
      }
    }
    
    const filterParam = searchParams.get('filter');
    if (filterParam === 'favorites') {
      return { type: 'favorites' };
    }
    if (filterParam === 'favorite_items') {
      return { type: 'favorite_items' };
    }
    if (filterParam === 'favorite_collections') {
      return { type: 'favorite_collections' };
    }
    if (filterParam === 'pinned') {
      return { type: 'pinned' };
    }
    if (filterParam === 'collections') {
      return { type: 'collections' };
    }
    if (filterParam === 'items') {
      return { type: 'items' };
    }
    
    const collectionParam = searchParams.get('collection');
    if (collectionParam) {
      const fromParam = searchParams.get('from') || undefined;
      return { type: 'collection', value: collectionParam, from: fromParam };
    }

    return { type: 'all' };
  }, [pathname, params, searchParams]);

  const [searchQuery, setSearchQuery] = useState('');

  // Sidebar controls
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [proMode, setProMode] = useState(true);

  // Drawer / Modals state
  const [selectedItem, setSelectedItem] = useState<ItemSummary | null>(null);
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  
  const [selectedCollection, setSelectedCollection] = useState<Collection | null>(null);
  const [isCollectionModalOpen, setIsCollectionModalOpen] = useState(false);

  // Global Confirmation Dialog State
  const [confirmDialog, setConfirmDialog] = useState<ConfirmDialogState | null>(null);

  const showConfirm = (config: Omit<ConfirmDialogState, 'isOpen'>) => {
    setConfirmDialog({ ...config, isOpen: true });
  };

  const closeConfirm = () => {
    setConfirmDialog(null);
  };

  const setActiveFilter = (filter: ActiveFilter) => {
    setMobileOpen(false); // Close mobile drawer when selection changes

    if (filter.type === 'type') {
      const plural = singularToPluralType(filter.value || '');
      router.push(`/items/${plural}`);
    } else if (filter.type === 'collection') {
      const currentFilter = searchParams.get('filter');
      let fromQuery = '';
      if (currentFilter === 'favorite_collections') {
        fromQuery = '&from=favorite_collections';
      } else if (currentFilter === 'collections') {
        fromQuery = '&from=collections';
      } else if (filter.from) {
        fromQuery = `&from=${filter.from}`;
      } else {
        const colObj = collections.find(c => c.id === filter.value);
        if (colObj?.isFavorite) {
          fromQuery = '&from=favorite_collections';
        } else {
          fromQuery = '&from=collections';
        }
      }
      router.push(`/dashboard?collection=${filter.value}${fromQuery}`);
    } else if (filter.type === 'favorites') {
      router.push('/dashboard?filter=favorites');
    } else if (filter.type === 'favorite_items') {
      router.push('/dashboard?filter=favorite_items');
    } else if (filter.type === 'favorite_collections') {
      router.push('/dashboard?filter=favorite_collections');
    } else if (filter.type === 'pinned') {
      router.push('/dashboard?filter=pinned');
    } else if (filter.type === 'collections') {
      router.push('/collections');
    } else if (filter.type === 'items') {
      router.push('/dashboard?filter=items');
    } else {
      router.push('/dashboard');
    }
  };

  // Favorite / Pin Toggles
  const handleToggleItemFavorite = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    const item = items.find(i => i.id === id);
    if (!item) return;
    const willFav = !item.isFavorite;

    showConfirm({
      title: willFav ? 'Favorite Item' : 'Unfavorite Item',
      message: `Are you sure you want to ${willFav ? 'add' : 'remove'} "${item.title}" ${willFav ? 'to' : 'from'} your favorites?`,
      confirmText: willFav ? 'Favorite' : 'Unfavorite',
      onConfirm: () => {
        setItems(prev => prev.map(i => 
          i.id === id ? { ...i, isFavorite: willFav } : i
        ));
        closeConfirm();
      }
    });
  };

  const handleToggleItemPin = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    const item = items.find(i => i.id === id);
    if (!item) return;
    const willPin = !item.isPinned;

    showConfirm({
      title: willPin ? 'Pin Item' : 'Unpin Item',
      message: `Are you sure you want to ${willPin ? 'pin' : 'unpin'} the item "${item.title}"?`,
      confirmText: willPin ? 'Pin' : 'Unpin',
      onConfirm: () => {
        setItems(prev => prev.map(i => 
          i.id === id ? { ...i, isPinned: willPin } : i
        ));
        closeConfirm();
      }
    });
  };

  const handleToggleCollectionFavorite = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    const col = collections.find(c => c.id === id);
    if (!col) return;
    const willFav = !col.isFavorite;

    showConfirm({
      title: willFav ? 'Favorite Collection' : 'Unfavorite Collection',
      message: `Are you sure you want to ${willFav ? 'add' : 'remove'} "${col.name}" ${willFav ? 'to' : 'from'} your favorite collections list?`,
      confirmText: willFav ? 'Favorite' : 'Unfavorite',
      onConfirm: () => {
        setCollections(prev => prev.map(c => 
          c.id === id ? { ...c, isFavorite: willFav } : c
        ));
        closeConfirm();
      }
    });
  };

  // Item Drawer Actions
  const handleOpenNewItemDrawer = () => {
    setSelectedItem(null);
    setIsDrawerOpen(true);
  };

  const handleOpenItemDetailDrawer = (item: ItemSummary) => {
    setSelectedItem(item);
    setIsDrawerOpen(true);
  };

  const handleSaveItem = (savedItem: Item, callback?: () => void) => {
    const isNew = !items.some(item => item.id === savedItem.id);

    showConfirm({
      title: isNew ? 'Create Item' : 'Save Changes',
      message: isNew 
        ? `Are you sure you want to create and save "${savedItem.title}"?`
        : `Are you sure you want to save your edits to "${savedItem.title}"?`,
      confirmText: isNew ? 'Create' : 'Save',
      onConfirm: () => {
        const summary = toItemSummary(savedItem);
        const ref = { id: savedItem.id, itemType: savedItem.itemType };
        cacheItemDetail(savedItem);
        setItems(prev => {
          const exists = prev.some(item => item.id === savedItem.id);
          if (exists) {
            return prev.map(item => item.id === savedItem.id ? summary : item);
          } else {
            return [summary, ...prev];
          }
        });

        // Also update collection associations
        if (savedItem.collections && savedItem.collections.length > 0) {
          setCollections(prev => prev.map(col => {
            const belongs = savedItem.collections.some(c => c.id === col.id);
            const hasItem = col.items.some(i => i.id === savedItem.id);

            if (belongs && !hasItem) {
              return {
                ...col,
                itemCount: col.itemCount + 1,
                items: [ref, ...col.items]
              };
            } else if (!belongs && hasItem) {
              return {
                ...col,
                itemCount: Math.max(0, col.itemCount - 1),
                items: col.items.filter(i => i.id !== savedItem.id)
              };
            } else if (belongs && hasItem) {
              return {
                ...col,
                items: col.items.map(i => i.id === savedItem.id ? ref : i)
              };
            }
            return col;
          }));
        }

        closeConfirm();
        if (callback) callback();
      }
    });
  };

  const handleDeleteItem = (id: string, callback?: () => void) => {
    const item = items.find(i => i.id === id);
    if (!item) return;

    showConfirm({
      title: 'Delete Item',
      message: `Are you sure you want to permanently delete "${item.title}"? This action cannot be undone.`,
      confirmText: 'Delete',
      isDestructive: true,
      onConfirm: () => {
        setItems(prev => prev.filter(item => item.id !== id));
        dropItemDetail(id);
        setCollections(prev => prev.map(col => ({
          ...col,
          items: col.items.filter(i => i.id !== id),
          itemCount: col.items.filter(i => i.id !== id).length
        })));
        closeConfirm();
        if (callback) callback();
      }
    });
  };

  // Collection Modal Actions
  const handleOpenNewCollectionModal = () => {
    setSelectedCollection(null);
    setIsCollectionModalOpen(true);
  };

  const handleSaveCollection = (savedCol: Collection, callback?: () => void) => {
    const isNew = !collections.some(c => c.id === savedCol.id);

    showConfirm({
      title: isNew ? 'Create Collection' : 'Save Changes',
      message: isNew 
        ? `Are you sure you want to create and save the collection "${savedCol.name}"?`
        : `Are you sure you want to save changes to the collection "${savedCol.name}"?`,
      confirmText: isNew ? 'Create' : 'Save',
      onConfirm: () => {
        setCollections(prev => {
          const exists = prev.some(c => c.id === savedCol.id);
          if (exists) {
            return prev.map(c => c.id === savedCol.id ? savedCol : c);
          } else {
            return [...prev, savedCol];
          }
        });
        closeConfirm();
        if (callback) callback();
      }
    });
  };

  const handleSelectCollectionCard = (id: string) => {
    const from = activeFilter.type === 'favorite_collections' || activeFilter.type === 'collections'
      ? activeFilter.type
      : undefined;
    setActiveFilter({ type: 'collection', value: id, from });
  };

  // Memoized Filtered & Sorted Lists
  const filteredItems = useMemo(() => {
    let itemsFiltered = [...items];

    if (activeFilter.type === 'favorites' || activeFilter.type === 'favorite_items') {
      itemsFiltered = itemsFiltered.filter(i => i.isFavorite);
    } else if (activeFilter.type === 'pinned') {
      itemsFiltered = itemsFiltered.filter(i => i.isPinned);
    } else if (activeFilter.type === 'type') {
      itemsFiltered = itemsFiltered.filter(i => i.itemType.name === activeFilter.value);
    } else if (activeFilter.type === 'collection') {
      const targetCol = collections.find(c => c.id === activeFilter.value);
      if (targetCol) {
        const itemIds = targetCol.items.map(item => item.id);
        itemsFiltered = itemsFiltered.filter(i => itemIds.includes(i.id));
      }
    } else if (activeFilter.type === 'favorite_collections' || activeFilter.type === 'collections') {
      return [];
    }

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      itemsFiltered = itemsFiltered.filter(item => 
        item.title.toLowerCase().includes(q) ||
        (item.description && item.description.toLowerCase().includes(q)) ||
        // Lists only carry a content preview; full-content search comes with server-side search
        (item.contentPreview && item.contentPreview.toLowerCase().includes(q)) ||
        item.tags.some(tag => tag.name.toLowerCase().includes(q)) ||
        item.itemType.name.toLowerCase().includes(q)
      );
    }

    // Sort items so pinned are first
    return itemsFiltered.sort((a, b) => {
      if (a.isPinned && !b.isPinned) return -1;
      if (!a.isPinned && b.isPinned) return 1;
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    });
  }, [items, collections, activeFilter, searchQuery]);

  const filteredCollections = useMemo(() => {
    let cols = [...collections];

    if (activeFilter.type === 'favorite_collections') {
      cols = cols.filter(c => c.isFavorite);
    } else if (activeFilter.type === 'favorites') {
      cols = cols.filter(c => c.isFavorite);
    } else if (activeFilter.type === 'collection') {
      cols = cols.filter(c => c.id === activeFilter.value);
    } else if (activeFilter.type === 'collections') {
      // Keep all collections
    } else if (activeFilter.type === 'pinned' || activeFilter.type === 'type' || activeFilter.type === 'items' || activeFilter.type === 'favorite_items') {
      return [];
    }

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      cols = cols.filter(col =>
        col.name.toLowerCase().includes(q) ||
        (col.description && col.description.toLowerCase().includes(q))
      );
    }

    return cols;
  }, [collections, activeFilter, searchQuery]);

  return (
    <DashboardContext.Provider
      value={{
        items,
        setItems,
        itemDetails,
        cacheItemDetail,
        loadItemDetail,
        collections,
        setCollections,
        itemTypes,
        setItemTypes,
        activeFilter,
        setActiveFilter,
        searchQuery,
        setSearchQuery,
        selectedItem,
        setSelectedItem,
        isDrawerOpen,
        setIsDrawerOpen,
        selectedCollection,
        setSelectedCollection,
        isCollectionModalOpen,
        setIsCollectionModalOpen,
        isCollapsed,
        setIsCollapsed,
        mobileOpen,
        setMobileOpen,
        proMode,
        setProMode,
        confirmDialog,
        showConfirm,
        closeConfirm,
        handleToggleItemFavorite,
        handleToggleItemPin,
        handleToggleCollectionFavorite,
        handleOpenNewItemDrawer,
        handleOpenItemDetailDrawer,
        handleSaveItem,
        handleDeleteItem,
        handleOpenNewCollectionModal,
        handleSaveCollection,
        handleSelectCollectionCard,
        filteredItems,
        filteredCollections,
      }}
    >
      {children}
    </DashboardContext.Provider>
  );
};

export const useDashboardContext = () => {
  const context = useContext(DashboardContext);
  if (!context) {
    throw new Error('useDashboardContext must be used within a DashboardProvider');
  }
  return context;
};
