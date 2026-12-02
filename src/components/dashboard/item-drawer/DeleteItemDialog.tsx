'use client';

import React from 'react';
import { Loader2, Trash2 } from 'lucide-react';
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogMedia,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Button } from '@/components/ui/button';

interface DeleteItemDialogProps {
  open: boolean;
  itemTitle: string;
  isDeleting: boolean;
  onOpenChange: (open: boolean) => void;
  onConfirm: () => void;
}

// Confirmation before permanently deleting an item. Stays open while the request runs.
export default function DeleteItemDialog({ open, itemTitle, isDeleting, onOpenChange, onConfirm }: DeleteItemDialogProps) {
  return (
    <AlertDialog
      open={open}
      onOpenChange={(next) => {
        if (!isDeleting) onOpenChange(next);
      }}
    >
      <AlertDialogContent className="bg-zinc-950 text-zinc-200 ring-zinc-800">
        <AlertDialogHeader>
          <AlertDialogMedia className="bg-red-500/10 text-red-500">
            <Trash2 />
          </AlertDialogMedia>
          <AlertDialogTitle className="text-zinc-100">Delete this item?</AlertDialogTitle>
          <AlertDialogDescription className="text-zinc-400">
            <span className="font-medium text-zinc-200 break-words">&ldquo;{itemTitle}&rdquo;</span>
            {' will be permanently deleted, along with its tags and collection links. This can’t be undone.'}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter className="border-zinc-800 bg-zinc-900/50">
          <AlertDialogCancel
            disabled={isDeleting}
            className="border-zinc-800 bg-zinc-900 text-zinc-300 hover:bg-zinc-800 hover:text-zinc-100"
          >
            Cancel
          </AlertDialogCancel>
          <Button
            onClick={onConfirm}
            disabled={isDeleting}
            className="bg-red-600 text-white hover:bg-red-500 focus-visible:ring-red-500/40"
          >
            {isDeleting ? <Loader2 className="animate-spin" aria-hidden="true" /> : <Trash2 aria-hidden="true" />}
            {isDeleting ? 'Deleting' : 'Delete'}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
