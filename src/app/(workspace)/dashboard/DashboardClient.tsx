'use client';

import React, { useMemo } from 'react';
import { useDashboardContext, singularToPluralType } from '@/context/DashboardContext';
import CollectionGrid from '@/components/dashboard/CollectionGrid';
import ItemGrid from '@/components/dashboard/ItemGrid';
import ItemCard from '@/components/dashboard/ItemCard';
import CollectionCard from '@/components/dashboard/CollectionCard';
import { 
  TrendingUp, 
  X, 
  Layers, 
  Folder, 
  Star, 
  Heart, 
  Pin, 
  Calendar,
  ArrowRight
} from 'lucide-react';
import Link from 'next/link';
import { sortItemsByRecent } from '@/lib/item-sort';
import {
  Breadcrumb,
  BreadcrumbList,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from '@/components/ui/breadcrumb';

interface DashboardClientProps {
  /** The signed-in user's first name, for the greeting */
  firstName?: string;
}

export default function DashboardClient({ firstName }: DashboardClientProps) {
  const {
    activeFilter,
    setActiveFilter,
    searchQuery,
    items,
    collections,
    filteredItems,
    filteredCollections,
    handleToggleCollectionFavorite,
    handleSelectCollectionCard,
    handleOpenItemDetailDrawer,
    handleToggleItemFavorite,
    handleToggleItemPin,
  } = useDashboardContext();

  // Derived dashboard widgets datasets (Max 4 items per section in cockpit)
  const recentCollections = useMemo(() => {
    return [...collections]
      .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime())
      .slice(0, 4);
  }, [collections]);

  const pinnedItems = useMemo(() => {
    return sortItemsByRecent(items.filter(i => i.isPinned)).slice(0, 4);
  }, [items]);

  const favoriteItems = useMemo(() => {
    return sortItemsByRecent(items.filter(i => i.isFavorite)).slice(0, 4);
  }, [items]);

  const recentItems = useMemo(() => {
    return sortItemsByRecent(items).slice(0, 4);
  }, [items]);

  const favoriteItemsCount = useMemo(() => {
    return items.filter(i => i.isFavorite).length;
  }, [items]);

  const favoriteCollectionsCount = useMemo(() => {
    return collections.filter(c => c.isFavorite).length;
  }, [collections]);

  return (
    <div className="space-y-8">
      {/* Dashboard Widgets View - rendered on Home when no search filter is active */}
      {activeFilter.type === 'all' && !searchQuery ? (
        <div className="space-y-8 animate-fade-in">
          {/* Welcome / Dashboard Insights Banner */}
          <div className="relative p-6 rounded-2xl bg-gradient-to-r from-blue-900/10 via-indigo-950/5 to-purple-950/10 border border-indigo-950/30 overflow-hidden flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div 
              className="absolute top-0 right-0 w-80 h-80 rounded-full opacity-5 blur-3xl"
              style={{ backgroundColor: '#8b5cf6' }}
            />
            <div className="space-y-1 relative">
              <div className="flex items-center gap-2 text-blue-400 font-semibold text-xs">
                <TrendingUp className="h-4 w-4" />
                <span>{firstName ? `Welcome back, ${firstName}!` : 'Welcome back!'}</span>
              </div>
              <h1 className="text-xl font-bold text-white tracking-tight">Your DevStash hub is active.</h1>
              <p className="text-xs text-zinc-400 max-w-xl">
                Quickly retrieve and save code snippets, prompt variables, Docker configurations, and bookmark URLs.
              </p>
            </div>

            <div className="flex items-center gap-3 shrink-0 relative">
              <div className="p-3 bg-zinc-900/60 border border-zinc-800/80 rounded-xl text-center min-w-[70px]">
                <span className="block text-lg font-bold text-white leading-none">{items.length}</span>
                <span className="text-[10px] text-zinc-500 font-medium mt-1 block">Saved items</span>
              </div>
              <div className="p-3 bg-zinc-900/60 border border-zinc-800/80 rounded-xl text-center min-w-[70px]">
                <span className="block text-lg font-bold text-white leading-none">{collections.length}</span>
                <span className="text-[10px] text-zinc-500 font-medium mt-1 block">Collections</span>
              </div>
            </div>
          </div>

          {/* 4 Clickable Stats Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {/* Items */}
            <button 
              onClick={() => setActiveFilter({ type: 'items' })}
              className="text-left cursor-pointer group bg-zinc-900/30 border border-zinc-800/80 rounded-xl p-5 hover:border-blue-500/40 hover:bg-blue-950/20 hover:shadow-[0_8px_28px_-6px_rgba(59,130,246,0.25),inset_0_0_25px_-12px_rgba(59,130,246,0.2)] transition-all duration-300 relative overflow-hidden focus:outline-hidden focus:ring-1 focus:ring-blue-500"
            >
              <div className="absolute top-0 right-0 w-24 h-24 bg-blue-500/5 rounded-full blur-2xl group-hover:bg-blue-500/15 transition-colors" />
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-zinc-400 tracking-wide">Items</span>
                <span className="p-2 rounded-lg bg-blue-500/10 text-blue-400">
                  <Layers className="h-4.5 w-4.5" />
                </span>
              </div>
              <div className="mt-4 flex items-baseline gap-1.5">
                <span className="text-2xl font-bold text-white tracking-tight">{items.length}</span>
                <span className="text-[10px] text-zinc-500">stashed</span>
              </div>
            </button>

            {/* Collections */}
            <button 
              onClick={() => setActiveFilter({ type: 'collections' })}
              className="text-left cursor-pointer group bg-zinc-900/30 border border-zinc-800/80 rounded-xl p-5 hover:border-emerald-500/40 hover:bg-emerald-950/20 hover:shadow-[0_8px_28px_-6px_rgba(16,185,129,0.25),inset_0_0_25px_-12px_rgba(16,185,129,0.2)] transition-all duration-300 relative overflow-hidden focus:outline-hidden focus:ring-1 focus:ring-emerald-500"
            >
              <div className="absolute top-0 right-0 w-24 h-24 bg-emerald-500/5 rounded-full blur-2xl group-hover:bg-emerald-500/15 transition-colors" />
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-zinc-400 tracking-wide">Collections</span>
                <span className="p-2 rounded-lg bg-emerald-500/10 text-emerald-400">
                  <Folder className="h-4.5 w-4.5" />
                </span>
              </div>
              <div className="mt-4 flex items-baseline gap-1.5">
                <span className="text-2xl font-bold text-white tracking-tight">{collections.length}</span>
                <span className="text-[10px] text-zinc-500">folders</span>
              </div>
            </button>

            {/* Favorite Items */}
            <button 
              onClick={() => setActiveFilter({ type: 'favorite_items' })}
              className="text-left cursor-pointer group bg-zinc-900/30 border border-zinc-800/80 rounded-xl p-5 hover:border-amber-500/40 hover:bg-amber-950/20 hover:shadow-[0_8px_28px_-6px_rgba(245,158,11,0.25),inset_0_0_25px_-12px_rgba(245,158,11,0.2)] transition-all duration-300 relative overflow-hidden focus:outline-hidden focus:ring-1 focus:ring-amber-500"
            >
              <div className="absolute top-0 right-0 w-24 h-24 bg-amber-500/5 rounded-full blur-2xl group-hover:bg-amber-500/15 transition-colors" />
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-zinc-400 tracking-wide">Favorite Items</span>
                <span className="p-2 rounded-lg bg-amber-500/10 text-amber-400">
                  <Star className="h-4.5 w-4.5 fill-amber-500/10" />
                </span>
              </div>
              <div className="mt-4 flex items-baseline gap-1.5">
                <span className="text-2xl font-bold text-white tracking-tight">{favoriteItemsCount}</span>
                <span className="text-[10px] text-zinc-500">starred</span>
              </div>
            </button>

            {/* Favorite Collections */}
            <button 
              onClick={() => setActiveFilter({ type: 'favorite_collections' })}
              className="text-left cursor-pointer group bg-zinc-900/30 border border-zinc-800/80 rounded-xl p-5 hover:border-pink-500/40 hover:bg-pink-950/20 hover:shadow-[0_8px_28px_-6px_rgba(236,72,153,0.25),inset_0_0_25px_-12px_rgba(236,72,153,0.2)] transition-all duration-300 relative overflow-hidden focus:outline-hidden focus:ring-1 focus:ring-pink-500"
            >
              <div className="absolute top-0 right-0 w-24 h-24 bg-pink-500/5 rounded-full blur-2xl group-hover:bg-pink-500/15 transition-colors" />
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-zinc-400 tracking-wide">Favorite Collections</span>
                <span className="p-2 rounded-lg bg-pink-500/10 text-pink-400">
                  <Heart className="h-4.5 w-4.5 fill-pink-500/10" />
                </span>
              </div>
              <div className="mt-4 flex items-baseline gap-1.5">
                <span className="text-2xl font-bold text-white tracking-tight">{favoriteCollectionsCount}</span>
                <span className="text-[10px] text-zinc-500">liked</span>
              </div>
            </button>
          </div>

          {/* Grid Layout Rows */}
          <div className="space-y-8 pt-2">
            
            {/* ROW 1: Pinned Items (left) alongside Favorite Items (right) */}
            <div className={pinnedItems.length > 0 ? "grid grid-cols-1 lg:grid-cols-2 gap-8" : "grid grid-cols-1 gap-8"}>
              
              {/* Pinned Items Section */}
              {pinnedItems.length > 0 && (
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Pin className="h-4 w-4 text-blue-400 fill-blue-500/10 shrink-0" />
                      <h2 className="text-sm font-bold uppercase tracking-wider text-zinc-400">
                        Pinned Items
                      </h2>
                      <span className="text-[10px] bg-blue-500/10 text-blue-400 px-2 py-0.5 rounded font-mono font-medium">
                        {items.filter(i => i.isPinned).length}
                      </span>
                    </div>
                    {items.filter(i => i.isPinned).length > 4 && (
                      <button 
                        onClick={() => setActiveFilter({ type: 'pinned' })}
                        className="text-xs text-blue-400 hover:text-blue-300 font-medium flex items-center gap-1 group cursor-pointer"
                      >
                        <span>View all</span>
                        <ArrowRight className="h-3 w-3 transition-transform group-hover:translate-x-0.5" />
                      </button>
                    )}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-2 gap-4">
                    {pinnedItems.map((item) => (
                      <ItemCard
                        key={item.id}
                        item={item}
                        variant="dashboard"
                        highlightAction="pinned"
                        onSelect={handleOpenItemDetailDrawer}
                        onTogglePin={handleToggleItemPin}
                      />
                    ))}
                  </div>
                </div>
              )}


              {/* Favorite Items Section */}
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Star className="h-4 w-4 text-amber-400 fill-amber-500/10 shrink-0" />
                    <h2 className="text-sm font-bold uppercase tracking-wider text-zinc-400">
                      Favorite Items
                    </h2>
                    <span className="text-[10px] bg-amber-500/10 text-amber-400 px-2 py-0.5 rounded font-mono font-medium">
                      {items.filter(i => i.isFavorite).length}
                    </span>
                  </div>
                  {items.filter(i => i.isFavorite).length > 4 && (
                    <button 
                      onClick={() => setActiveFilter({ type: 'favorites' })}
                      className="text-xs text-amber-400 hover:text-amber-300 font-medium flex items-center gap-1 group cursor-pointer"
                    >
                      <span>View all</span>
                      <ArrowRight className="h-3 w-3 transition-transform group-hover:translate-x-0.5" />
                    </button>
                  )}
                </div>

                {favoriteItems.length === 0 ? (
                  <div className="p-6 border border-zinc-800/60 rounded-xl bg-zinc-900/10 text-center">
                    <p className="text-xs text-zinc-500">No favorite items. Star items to add them here.</p>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-2 gap-4">
                    {favoriteItems.map((item) => (
                      <ItemCard
                        key={item.id}
                        item={item}
                        variant="dashboard"
                        highlightAction="favorite"
                        onSelect={handleOpenItemDetailDrawer}
                        onToggleFavorite={handleToggleItemFavorite}
                      />
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* ROW 2: Recent Items (left) alongside Recent Collections (right) */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
              
              {/* Recent Items Section */}
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Calendar className="h-4 w-4 text-purple-400 shrink-0" />
                    <h2 className="text-sm font-bold uppercase tracking-wider text-zinc-400">
                      Recent Items
                    </h2>
                    <span className="text-[10px] bg-purple-500/10 text-purple-400 px-2 py-0.5 rounded font-mono font-medium">
                      {items.length}
                    </span>
                  </div>
                  {items.length > 4 && (
                    <button 
                      onClick={() => setActiveFilter({ type: 'items' })}
                      className="text-xs text-purple-400 hover:text-purple-300 font-medium flex items-center gap-1 group cursor-pointer"
                    >
                      <span>View all</span>
                      <ArrowRight className="h-3 w-3 transition-transform group-hover:translate-x-0.5" />
                    </button>
                  )}
                </div>

                <div className="space-y-3">
                  {recentItems.map((item) => (
                    <ItemCard
                      key={item.id}
                      item={item}
                      variant="compact"
                      onSelect={handleOpenItemDetailDrawer}
                    />
                  ))}
                </div>
              </div>

              {/* Recent Collections Section */}
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Folder className="h-4 w-4 text-emerald-400 shrink-0" />
                    <h2 className="text-sm font-bold uppercase tracking-wider text-zinc-400">
                      Recent Collections
                    </h2>
                    <span className="text-[10px] bg-emerald-500/10 text-emerald-400 px-2 py-0.5 rounded font-mono font-medium">
                      {collections.length}
                    </span>
                  </div>
                  {collections.length > 4 && (
                    <button 
                      onClick={() => setActiveFilter({ type: 'collections' })}
                      className="text-xs text-emerald-400 hover:text-emerald-300 font-medium flex items-center gap-1 group cursor-pointer"
                    >
                      <span>View all</span>
                      <ArrowRight className="h-3 w-3 transition-transform group-hover:translate-x-0.5" />
                    </button>
                  )}
                </div>

                <div className="space-y-3">
                  {recentCollections.map((col) => (
                    <CollectionCard
                      key={col.id}
                      collection={col}
                      variant="compact"
                      onSelect={handleSelectCollectionCard}
                    />
                  ))}
                </div>
              </div>

            </div>

          </div>
        </div>
      ) : (
        /* Regular list views (grids for search, active filters, or View All view) */
        <div className="space-y-8 animate-fade-in">
          {/* Active Filter Title (Breadcrumbs) */}
          {activeFilter.type !== 'all' && (
            <div className="flex items-center justify-between pb-3 border-b border-zinc-800/40">
              <Breadcrumb>
                <BreadcrumbList className="text-xs sm:text-sm">
                  <BreadcrumbItem>
                    <BreadcrumbLink render={<Link href="/dashboard" />}>
                      Dashboard
                    </BreadcrumbLink>
                  </BreadcrumbItem>
                  
                  {activeFilter.type === 'collection' ? (
                    (() => {
                      const selectedCol = collections.find(c => c.id === activeFilter.value);
                      const isFromFavorites = activeFilter.from === 'favorite_collections';
                      return (
                        <>
                          <BreadcrumbSeparator />
                          <BreadcrumbItem>
                            {isFromFavorites ? (
                              <BreadcrumbLink render={<Link href="/dashboard?filter=favorite_collections" />}>
                                Favorite Collections
                              </BreadcrumbLink>
                            ) : (
                              <BreadcrumbLink render={<Link href="/dashboard?filter=collections" />}>
                                Collections
                              </BreadcrumbLink>
                            )}
                          </BreadcrumbItem>
                          <BreadcrumbSeparator />
                          <BreadcrumbItem>
                            <BreadcrumbPage>
                              {selectedCol?.name || 'Collection'}
                            </BreadcrumbPage>
                          </BreadcrumbItem>
                        </>
                      );
                    })()
                  ) : (
                    <>
                      <BreadcrumbSeparator />
                      <BreadcrumbItem>
                        <BreadcrumbPage>
                          {activeFilter.type === 'collections'
                            ? 'All Collections'
                            : activeFilter.type === 'favorite_collections'
                            ? 'Favorite Collections'
                            : activeFilter.type === 'items'
                            ? 'All Items'
                            : activeFilter.type === 'pinned'
                            ? 'Pinned Items'
                            : activeFilter.type === 'favorites'
                            ? 'Favorites'
                            : activeFilter.type === 'favorite_items'
                            ? 'Favorite Items'
                            : activeFilter.type === 'type' && activeFilter.value
                            ? singularToPluralType(activeFilter.value)
                            : activeFilter.value || activeFilter.type}
                        </BreadcrumbPage>
                      </BreadcrumbItem>
                    </>
                  )}
                </BreadcrumbList>
              </Breadcrumb>
              
              <button 
                onClick={() => {
                  setActiveFilter({ type: 'all' });
                }}
                className="text-xs text-zinc-500 hover:text-zinc-300 font-medium flex items-center gap-1 px-2.5 py-1 rounded hover:bg-zinc-900 border border-transparent hover:border-zinc-800 transition-all cursor-pointer"
              >
                <X className="h-3 w-3" />
                <span>Clear Filter</span>
              </button>
            </div>
          )}

          {/* 1. Collections Grid */}
          {filteredCollections.length > 0 && (
            <CollectionGrid 
              collections={filteredCollections}
              activeCollectionId={activeFilter.type === 'collection' ? activeFilter.value : undefined}
              onCollectionSelect={handleSelectCollectionCard}
              onToggleFavorite={handleToggleCollectionFavorite}
            />
          )}

          {/* 2. Items list / Grid */}
          {filteredItems.length > 0 && (
            <ItemGrid 
              items={filteredItems}
              onItemSelect={handleOpenItemDetailDrawer}
              onToggleFavorite={handleToggleItemFavorite}
              onTogglePin={handleToggleItemPin}
            />
          )}
        </div>
      )}
    </div>
  );
}
