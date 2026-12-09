import React, { useEffect, useState } from 'react';
import styled from 'styled-components';
import moment from 'moment';
import {
  deleteBookCommentApi,
  getBookCommentsApi,
  postBookCommentApi,
  updateBookCommentApi,
} from '../../api/services/comments';
import { CommentModel } from '../../models/comment';
import UButton from '../UI/Button/UButton';
import { useAppSelector } from '../../store/hooks';
import defaultProfileIco from '../../assets/profile-ico.svg';

interface IProps {
  bookId: string
};

const Comments: React.FC<IProps> = ({ bookId }) => {
  const user = useAppSelector((state) => state.userSlice.user);

  const [text, setText] = useState('');
  const [comments, setComments] = useState<CommentModel[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [editingCommentId, setEditingCommentId] = useState<string | null>(null);
  const [editingText, setEditingText] = useState<string>('');
  const [isActionPending, setIsActionPending] = useState<boolean>(false);

  useEffect(() => {
    let active = true;
    setComments([]);
    setEditingCommentId(null);
    setEditingText('');

    (async () => {
      try {
        const loaded = await getBookCommentsApi(bookId);
        if (active) {
          setComments(loaded);
        }
      } catch (error) {
        console.error('Error loading comments >> ', error);
      }
    })();

    return () => {
      active = false;
    };
  }, [bookId]);

  const canManageComment = (comment: CommentModel): boolean => {
    if (!user) return false;
    if (user.role === 'admin') return true;
    return comment.userId != null && comment.userId === user.userId;
  };

  const handlePostComment = async () => {
    const trimmed = text.trim();
    if (trimmed.length < 1 || isSubmitting) return;

    try {
      setIsSubmitting(true);
      const savedComment = await postBookCommentApi(bookId, trimmed);
      setText('');
      setComments((state) => [...state, savedComment]);
    } catch (error) {
      console.error('Error posting comment >> ', error);
    } finally {
      setIsSubmitting(false);
    }
  };

  const startEditing = (comment: CommentModel) => {
    setEditingCommentId(comment.commentId);
    setEditingText(comment.text);
  };

  const cancelEditing = () => {
    setEditingCommentId(null);
    setEditingText('');
  };

  const handleSaveEdit = async (commentId: string) => {
    const trimmed = editingText.trim();
    if (trimmed.length < 1 || isActionPending) return;

    try {
      setIsActionPending(true);
      const updated = await updateBookCommentApi(bookId, commentId, trimmed);
      setComments((prev) =>
        prev.map((c) => (c.commentId === commentId ? updated : c)),
      );
      setEditingCommentId(null);
      setEditingText('');
    } catch (error) {
      console.error('Error updating comment >> ', error);
    } finally {
      setIsActionPending(false);
    }
  };

  const handleDeleteComment = async (commentId: string) => {
    if (isActionPending) return;

    try {
      setIsActionPending(true);
      await deleteBookCommentApi(bookId, commentId);
      setComments((prev) => prev.filter((c) => c.commentId !== commentId));
      if (editingCommentId === commentId) {
        cancelEditing();
      }
    } catch (error) {
      console.error('Error deleting comment >> ', error);
    } finally {
      setIsActionPending(false);
    }
  };

  if (comments.length === 0 && !user) return null;

  return (
    <Body>
      <h2 className={'comments__title'}>Comments</h2>

      {comments.map((item) => {
        const isEditing = editingCommentId === item.commentId;
        const canManage = canManageComment(item);

        return (
          <div className={'comment'} key={item.commentId}>
            <div className={'comment__photo'}>
              <img src={item.photo || defaultProfileIco} alt={'photo'} />
            </div>

            <div className={'comment__description'}>
              <div className={'comment__header'}>
                <h4 className={'comment__author'}>{item.author}</h4>

                {canManage && !isEditing && (
                  <div className={'comment__actions'}>
                    <button
                      type={'button'}
                      className={'comment__action-btn'}
                      onClick={() => startEditing(item)}
                    >
                      Edit
                    </button>
                    <button
                      type={'button'}
                      className={'comment__action-btn comment__action-btn--danger'}
                      onClick={() => handleDeleteComment(item.commentId)}
                    >
                      Delete
                    </button>
                  </div>
                )}
              </div>

              <span className={'comment__timer'}>
                Left a comment {moment(item.timer, 'DD-MM-YYYY, h:mm a').fromNow()}
                {item.edited ? ' (edited)' : ''}
              </span>

              {isEditing ? (
                <div className={'comment__edit-box'}>
                  <textarea
                    className={'comment__edit-textarea'}
                    value={editingText}
                    onChange={(e) => setEditingText(e.target.value)}
                  />
                  <div className={'comment__edit-controls'}>
                    <button
                      type={'button'}
                      className={'comment__save-btn'}
                      onClick={() => handleSaveEdit(item.commentId)}
                      disabled={isActionPending}
                    >
                      Save
                    </button>
                    <button
                      type={'button'}
                      className={'comment__cancel-btn'}
                      onClick={cancelEditing}
                      disabled={isActionPending}
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              ) : (
                <p className={'comment__text'}>{item.text}</p>
              )}
            </div>
          </div>
        );
      })}

      {user && <>
        <textarea
          className={'comment__textarea'}
          placeholder={'Write here'}
          value={text}
          onChange={(e) => setText(e.target.value)}
        />
        <UButton text={'Post comment'} view={'primary'} onClick={handlePostComment} />
      </>}
    </Body>
  );
};

export default Comments;

const Body = styled.section`
  display: flex;
  flex-direction: column;
  max-width: 700px;

  .comments__title {
    font-weight: 700;
    font-size: 40px;
    line-height: 60px;
    color: var(--dark__blue); 

    @media screen and (max-width: 520px) {
      font-size: 32px;
    }
  }

  .comment {
    display: flex;
    background: var(--light);
    border-radius: 15px;
    padding: 32px;
    margin-bottom: 10px;

    @media screen and (max-width: 520px) {
      padding: 16px;
    }

    &__photo img {
      width: 50px;
      height: 50px;
      border-radius: 50%;
      border: 1px solid #00000025;
      object-fit: cover;
    }

    &__description {
      display: flex;
      flex-direction: column;
      margin-left: 20px;
      width: 100%;
    }

    &__header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 12px;
    }

    &__actions {
      display: flex;
      gap: 12px;
    }

    &__action-btn {
      background: none;
      border: none;
      padding: 0;
      font-size: 13px;
      font-weight: 500;
      color: var(--dark_green);
      cursor: pointer;
      text-decoration: underline;

      &--danger {
        color: #c30052;
      }
    }

    &__author {
      margin: 0;
      font-weight: 600;
      font-size: 16px;
      line-height: 24px;
      letter-spacing: 0.75px;
      color: var(--dark__blue);
    }

    &__timer {
      font-weight: 500;
      font-size: 12px;
      line-height: 18px;
      letter-spacing: 0.75px;    
      color: var(--dark_grey);
      margin-bottom: 6px;
    }

    &__text {
      margin: 0;
      font-weight: 500;
      font-size: 16px;
      line-height: 24px;
      letter-spacing: 0.75px;
      color: var(--dark__blue);
      white-space: pre-wrap;
          
      @media screen and (max-width: 520px) {
        font-size: 14px;
      }
    }

    &__edit-box {
      display: flex;
      flex-direction: column;
      gap: 10px;
      margin-top: 6px;
    }

    &__edit-textarea {
      padding: 12px 14px;
      border-radius: 12px;
      background: #ffffff;
      border: 1px solid #d6d8e7;
      font-weight: 400;
      font-size: 15px;
      line-height: 24px;
      outline: none;
      resize: vertical;
      min-height: 80px;
      font-family: inherit;
    }

    &__edit-controls {
      display: flex;
      gap: 10px;
    }

    &__save-btn,
    &__cancel-btn {
      padding: 6px 16px;
      border-radius: 10px;
      font-size: 14px;
      font-weight: 500;
      cursor: pointer;
      border: none;
    }

    &__save-btn {
      background: var(--dark_blue);
      color: #ffffff;
    }

    &__cancel-btn {
      background: #e4e7ec;
      color: var(--dark__blue);
    }

    &__textarea {
      margin: 60px 0 30px;
      padding: 20px 24px;
      border-radius: 15px;
      background: var(--light);
      border: none;
      font-weight: 400;
      font-size: 16px;
      line-height: 28px;
      letter-spacing: 0.75px;  
      outline: none;
      resize: none;
      height: 120px;
    }
  }
`;
