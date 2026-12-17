import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Heart, MessageCircle, Share2, Trash2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { api, extractErrorMessage } from '../services/api';
import { CommunityPost, PostComment } from '../types';
import { formatDateShort } from '../utils/helpers';
import { Avatar } from './Avatar';

interface CommunityPostCardProps {
  post: CommunityPost;
  onPostUpdated: (updated: CommunityPost) => void;
  onPostDeleted: (postId: string) => void;
}

export function CommunityPostCard({
  post,
  onPostUpdated,
  onPostDeleted,
}: CommunityPostCardProps) {
  const { user } = useAuth();
  const { showToast } = useToast();

  const [commentsOpen, setCommentsOpen] = useState(false);
  const [comments, setComments] = useState<PostComment[]>([]);
  const [loadingComments, setLoadingComments] = useState(false);
  const [newComment, setNewComment] = useState('');
  const [replyingTo, setReplyingTo] = useState<string | null>(null);
  const [replyText, setReplyText] = useState('');
  const [submittingComment, setSubmittingComment] = useState(false);

  const isLiked = user ? post.likes.includes(user.id) : false;

  const handleToggleLike = async () => {
    if (!user) {
      showToast('Please sign in to like posts.', 'info');
      return;
    }
    try {
      const res = await api.post<{ post: CommunityPost }>(`/community/${post.id}/like`);
      onPostUpdated({ ...post, likes: res.data.post.likes });
    } catch (err) {
      showToast(extractErrorMessage(err), 'error');
    }
  };

  const loadComments = async () => {
    setLoadingComments(true);
    try {
      const res = await api.get<{ comments: PostComment[] }>(`/comments/${post.id}`);
      setComments(res.data.comments);
    } catch (err) {
      showToast(extractErrorMessage(err), 'error');
    } finally {
      setLoadingComments(false);
    }
  };

  const handleToggleComments = () => {
    const next = !commentsOpen;
    setCommentsOpen(next);
    if (next && comments.length === 0) {
      loadComments();
    }
  };

  const handleAddComment = async (e: React.FormEvent, parentCommentId: string | null = null) => {
    e.preventDefault();
    if (!user) {
      showToast('Please sign in to join the discussion.', 'info');
      return;
    }
    const content = (parentCommentId ? replyText : newComment).trim();
    if (!content) return;

    setSubmittingComment(true);
    try {
      const res = await api.post<{ comments: PostComment[] }>(`/comments/${post.id}`, {
        content,
        parentCommentId,
      });
      setComments(res.data.comments);
      onPostUpdated({ ...post, commentCount: post.commentCount + 1 });
      if (parentCommentId) {
        setReplyText('');
        setReplyingTo(null);
      } else {
        setNewComment('');
      }
    } catch (err) {
      showToast(extractErrorMessage(err), 'error');
    } finally {
      setSubmittingComment(false);
    }
  };

  const handleLikeComment = async (commentId: string) => {
    if (!user) {
      showToast('Please sign in to like comments.', 'info');
      return;
    }
    try {
      await api.post(`/comments/${commentId}/like`);
      await loadComments();
    } catch (err) {
      showToast(extractErrorMessage(err), 'error');
    }
  };

  const handleShare = async () => {
    const url = `${window.location.origin}/community?search=${encodeURIComponent(post.title)}`;
    await navigator.clipboard.writeText(url).catch(() => {});
    showToast('Post link copied to clipboard.', 'success');
  };

  const handleDelete = async () => {
    try {
      await api.delete(`/community/${post.id}`);
      onPostDeleted(post.id);
      showToast('Post removed.', 'info');
    } catch (err) {
      showToast(extractErrorMessage(err), 'error');
    }
  };

  return (
    <article className="rounded-xl border border-slate-200 bg-white p-6 space-y-4">
      {/* Author Header */}
      <div className="flex items-start justify-between gap-4">
        <div className="flex items-center gap-3">
          <Avatar
            src={post.author?.avatarUrl}
            name={post.author?.name || 'Member'}
            size="md"
          />
          <div>
            <div className="flex flex-wrap items-center gap-2 text-sm">
              <span className="font-bold text-[#061e47]">
                {post.author?.name || 'Community Member'}
              </span>
              <span aria-hidden="true" className="text-slate-300">·</span>
              <span className="text-xs font-semibold text-[#2b6ad0] capitalize">
                {post.author?.role || 'Member'}
              </span>
              {post.author?.company && (
                <>
                  <span aria-hidden="true" className="text-slate-300">·</span>
                  <span className="text-xs text-slate-500">{post.author.company}</span>
                </>
              )}
            </div>
            <div className="mt-0.5 flex flex-wrap items-center gap-2 text-xs text-slate-500">
              <span className="font-semibold text-[#1f4591]">{post.category}</span>
              {post.company && (
                <>
                  <span aria-hidden="true">·</span>
                  <span>{post.company}</span>
                </>
              )}
              {post.jobRole && (
                <>
                  <span aria-hidden="true">·</span>
                  <span>{post.jobRole}</span>
                </>
              )}
              {post.experienceLevel && (
                <>
                  <span aria-hidden="true">·</span>
                  <span>{post.experienceLevel}</span>
                </>
              )}
              <span aria-hidden="true">·</span>
              <span className="font-mono">{formatDateShort(post.createdAt)}</span>
            </div>
          </div>
        </div>

        {user?.id === post.authorId && (
          <button
            type="button"
            aria-label={`Delete post ${post.title}`}
            onClick={handleDelete}
            className="text-slate-400 hover:text-red-600 p-1 transition-colors"
          >
            <Trash2 className="h-4 w-4" />
          </button>
        )}
      </div>

      {/* Post Body */}
      <div className="space-y-3">
        <h3 className="text-lg font-bold text-[#061e47] leading-snug">{post.title}</h3>
        <p className="text-sm text-slate-700 leading-relaxed whitespace-pre-line">{post.content}</p>
        {post.imageUrl && (
          <div className="rounded-lg overflow-hidden border border-slate-200 bg-slate-50">
            <img
              src={post.imageUrl}
              alt={post.title}
              referrerPolicy="no-referrer"
              className="max-h-80 w-full object-cover"
            />
          </div>
        )}
      </div>

      {/* Actions Row */}
      <div className="pt-3 border-t border-slate-100 flex items-center gap-6 text-xs font-medium text-slate-600">
        <button
          type="button"
          onClick={handleToggleLike}
          className={`inline-flex items-center gap-1.5 transition-colors ${
            isLiked ? 'text-[#1f4591] font-semibold' : 'hover:text-[#1f4591]'
          }`}
        >
          <Heart className={`h-4 w-4 ${isLiked ? 'fill-[#1f4591]' : ''}`} />
          <span className="font-mono tabular-nums">{post.likes.length}</span>
          <span>{post.likes.length === 1 ? 'Like' : 'Likes'}</span>
        </button>

        <button
          type="button"
          onClick={handleToggleComments}
          className="inline-flex items-center gap-1.5 hover:text-[#1f4591] transition-colors"
        >
          <MessageCircle className="h-4 w-4" />
          <span className="font-mono tabular-nums">{post.commentCount}</span>
          <span>{post.commentCount === 1 ? 'Comment' : 'Comments'}</span>
        </button>

        <button
          type="button"
          onClick={handleShare}
          className="inline-flex items-center gap-1.5 hover:text-[#1f4591] transition-colors"
        >
          <Share2 className="h-4 w-4" />
          <span>Share</span>
        </button>
      </div>

      {/* Comments & Nested Replies */}
      {commentsOpen && (
        <div className="pt-4 border-t border-slate-200 space-y-4">
          {user ? (
            <form onSubmit={(e) => handleAddComment(e, null)} className="flex gap-2">
              <input
                type="text"
                aria-label="Write a comment"
                value={newComment}
                onChange={(e) => setNewComment(e.target.value)}
                placeholder="Ask a follow-up question or share your insight..."
                className="flex-1 rounded-lg border border-slate-300 px-3.5 py-2 text-sm text-[#061e47] focus:border-[#2b6ad0] focus:outline-none"
              />
              <button
                type="submit"
                disabled={submittingComment || !newComment.trim()}
                className="rounded-lg bg-[#1f4591] hover:bg-[#2b6ad0] disabled:opacity-50 px-4 py-2 text-xs font-semibold text-white whitespace-nowrap"
              >
                Post Comment
              </button>
            </form>
          ) : (
            <p className="text-xs text-slate-500">
              <Link to="/login" className="font-semibold text-[#2b6ad0] hover:underline">
                Sign in
              </Link>{' '}
              to comment or reply to this discussion.
            </p>
          )}

          {loadingComments ? (
            <p className="text-xs text-slate-500">Loading discussion...</p>
          ) : comments.length === 0 ? (
            <p className="text-xs text-slate-500">No comments yet. Start the discussion above.</p>
          ) : (
            <div className="space-y-4">
              {comments.map((comment) => {
                const likedCmt = user ? comment.likes.includes(user.id) : false;
                return (
                  <div key={comment.id} className="space-y-2.5">
                    <div className="rounded-lg bg-[#f4f8fe] border border-slate-200 p-3.5">
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <div className="flex items-center gap-2">
                          <Avatar
                            src={comment.author?.avatarUrl}
                            name={comment.author?.name || 'Member'}
                            size="xs"
                          />
                          <span className="font-semibold text-[#061e47]">
                            {comment.author?.name || 'Member'}
                          </span>
                          <span aria-hidden="true" className="text-slate-300">·</span>
                          <span className="text-[#2b6ad0] capitalize">
                            {comment.author?.role || 'Member'}
                          </span>
                        </div>
                        <span className="font-mono text-slate-500">
                          {formatDateShort(comment.createdAt)}
                        </span>
                      </div>
                      <p className="mt-2 text-sm text-slate-700 leading-relaxed">{comment.content}</p>
                      <div className="mt-2 flex items-center gap-4 text-xs text-slate-500">
                        <button
                          type="button"
                          onClick={() => handleLikeComment(comment.id)}
                          className={`inline-flex items-center gap-1 ${
                            likedCmt ? 'text-[#1f4591] font-semibold' : 'hover:text-[#1f4591]'
                          }`}
                        >
                          <Heart className={`h-3.5 w-3.5 ${likedCmt ? 'fill-[#1f4591]' : ''}`} />
                          <span className="font-mono tabular-nums">{comment.likes.length}</span>
                          <span>Like</span>
                        </button>
                        {user && (
                          <button
                            type="button"
                            onClick={() =>
                              setReplyingTo(replyingTo === comment.id ? null : comment.id)
                            }
                            className="hover:text-[#1f4591] font-medium"
                          >
                            Reply
                          </button>
                        )}
                      </div>
                    </div>

                    {replyingTo === comment.id && (
                      <form
                        onSubmit={(e) => handleAddComment(e, comment.id)}
                        className="ml-6 flex gap-2"
                      >
                        <input
                          type="text"
                          aria-label="Write a reply"
                          value={replyText}
                          onChange={(e) => setReplyText(e.target.value)}
                          placeholder={`Reply to ${comment.author?.name || 'comment'}...`}
                          className="flex-1 rounded-lg border border-slate-300 px-3 py-1.5 text-xs text-[#061e47] focus:border-[#2b6ad0] focus:outline-none"
                        />
                        <button
                          type="submit"
                          disabled={submittingComment || !replyText.trim()}
                          className="rounded-lg bg-[#2b6ad0] px-3 py-1.5 text-xs font-semibold text-white"
                        >
                          Reply
                        </button>
                      </form>
                    )}

                    {/* Nested Replies */}
                    {comment.replies.length > 0 && (
                      <div className="ml-6 space-y-2 border-l border-slate-200 pl-4">
                        {comment.replies.map((reply) => (
                          <div
                            key={reply.id}
                            className="rounded-lg bg-white border border-slate-200 p-3"
                          >
                            <div className="flex items-center justify-between gap-2 text-xs">
                              <div className="flex items-center gap-2">
                                <Avatar
                                  src={reply.author?.avatarUrl}
                                  name={reply.author?.name || 'Member'}
                                  size="xs"
                                />
                                <span className="font-semibold text-[#061e47]">
                                  {reply.author?.name || 'Member'}
                                </span>
                                <span className="text-[#2b6ad0] capitalize">
                                  {reply.author?.role || 'Member'}
                                </span>
                              </div>
                              <span className="font-mono text-slate-500">
                                {formatDateShort(reply.createdAt)}
                              </span>
                            </div>
                            <p className="mt-1.5 text-xs sm:text-sm text-slate-700">
                              {reply.content}
                            </p>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </article>
  );
}
