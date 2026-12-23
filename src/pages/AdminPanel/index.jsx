import { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import moment from 'moment';
import { toast } from 'react-toastify';
import {
  Container, Row, Col, Card, CardBody, Button, Input, Label, FormGroup,
  Modal, ModalHeader, ModalBody, ModalFooter, Table, Spinner,
} from 'reactstrap';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import {
  faPlus, faPenToSquare, faEnvelope, faBan, faCheck, faUsers, faXmark,
  faKey, faCopy,
} from '@fortawesome/free-solid-svg-icons';

import {
  getUsersRequest,
  getGroupsRequest,
  createUserRequest,
  toggleBanRequest,
  updateUserGroupRequest,
  updateAdminUserRequest,
  deleteUserRequest,
  resetPasswordEmailRequest,
  clearAdminError,
  clearAdminCreated,
  clearAdminUpdated,
  clearAdminReset,
  clearAdminDeleted,
} from '../../redux/admin/adminReducer';
import { isAdmin } from '../../helpers/configs';
import FloatingActionMenu from '../../components/ui/FloatingActionMenu';
import Pagination from '../../components/ui/Pagination';
import ConfirmDeleteButton from '../../components/ui/ConfirmDeleteButton';

const emptyCreateForm = {
  fullName: '',
  username: '',
  email: '',
  password: '',
  profession: 'newUser',
  groupId: '',
};

function getInitials(name) {
  if (!name) return '?';
  const parts = String(name).trim().split(/\s+/).filter(Boolean);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export default function AdminPanel() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { t } = useTranslation();

  const account = useSelector((state) => state.account.value || {});
  const { users, groups } = useSelector((state) => state.admin.value);
  const {
    error, loading, lastCreatedAt, lastUpdatedAt, lastReset, lastDeletedAt,
  } = useSelector((state) => state.admin);

  const isUserAdmin = isAdmin(account?.rights);
  const hasAccount = !!localStorage.getItem('token');

  const [createOpen, setCreateOpen] = useState(false);
  const [createForm, setCreateForm] = useState(emptyCreateForm);
  const [editOpen, setEditOpen] = useState(false);
  const [editingUser, setEditingUser] = useState(null);
  const [editForm, setEditForm] = useState({ fullName: '', username: '', email: '', profession: '', groupId: '' });
  const [previewLink, setPreviewLink] = useState('');
  const [pageIndex, setPageIndex] = useState(0);
  const [pageSize, setPageSize] = useState(10);

  const userList = users || [];
  const pageCount = Math.max(1, Math.ceil(userList.length / pageSize));
  const pagedUsers = userList.slice(pageIndex * pageSize, (pageIndex + 1) * pageSize);

  useEffect(() => {
    const maxPage = Math.max(0, Math.ceil(userList.length / pageSize) - 1);
    if (pageIndex > maxPage) setPageIndex(maxPage);
  }, [userList.length, pageIndex, pageSize]);

  useEffect(() => {
    if (hasAccount && !isUserAdmin) {
      navigate('/dashboard', { replace: true });
    }
  }, [hasAccount, isUserAdmin, navigate]);

  useEffect(() => {
    if (!isUserAdmin) return;
    dispatch(getUsersRequest());
    dispatch(getGroupsRequest());
  }, [dispatch, isUserAdmin]);

  useEffect(() => {
    if (!error) return;
    toast.error(error);
    dispatch(clearAdminError());
  }, [error, dispatch]);

  useEffect(() => {
    if (!lastCreatedAt) return;
    toast.success(t('admin_userCreated'));
    dispatch(clearAdminCreated());
  }, [lastCreatedAt, dispatch, t]);

  useEffect(() => {
    if (!lastUpdatedAt) return;
    toast.success(t('admin_userUpdated'));
    dispatch(clearAdminUpdated());
  }, [lastUpdatedAt, dispatch, t]);

  useEffect(() => {
    if (!lastDeletedAt) return;
    toast.success(t('admin_userDeleted'));
    dispatch(clearAdminDeleted());
  }, [lastDeletedAt, dispatch, t]);

  useEffect(() => {
    if (!lastReset) return;
    if (lastReset.emailSent) {
      toast.success(t('admin_resetEmailSent', { email: lastReset.email }));
    } else {
      toast.info(t('admin_resetEmailDev'));
      setPreviewLink(lastReset.previewLink || '');
    }
    dispatch(clearAdminReset());
  }, [lastReset, dispatch, t]);

  if (!isUserAdmin) {
    return null;
  }

  const groupIdOf = (user) => (
    typeof user?.groupId === 'object' && user?.groupId !== null
      ? user.groupId._id
      : user?.groupId
  );

  const groupLabel = (user) => {
    const gid = groupIdOf(user);
    const group = groups.find((g) => g._id === gid);
    return group?.lib || user?.groupId?.lib || t('admin_noGroup');
  };

  const handleCreate = () => {
    if (!createForm.fullName.trim() || !createForm.username.trim() || !createForm.password) {
      toast.error(t('admin_requiredFields'));
      return;
    }
    if (createForm.password.length < 8) {
      toast.error(t('admin_passwordMin'));
      return;
    }
    const payload = {
      fullName: createForm.fullName.trim(),
      username: createForm.username.trim(),
      email: createForm.email.trim(),
      password: createForm.password,
      profession: createForm.profession || 'newUser',
    };
    if (createForm.groupId) payload.groupId = createForm.groupId;
    dispatch(createUserRequest(payload));
    setCreateOpen(false);
    setCreateForm(emptyCreateForm);
  };

  const openEdit = (user) => {
    setEditingUser(user);
    setEditForm({
      fullName: user.fullName || '',
      username: user.username || '',
      email: user.email || '',
      profession: user.profession || 'newUser',
      groupId: groupIdOf(user) || '',
    });
    setEditOpen(true);
  };

  const handleEditSave = () => {
    if (!editingUser) return;
    if (!editForm.fullName.trim() || !editForm.username.trim()) {
      toast.error(t('admin_requiredFields'));
      return;
    }
    const fields = {
      fullName: editForm.fullName.trim(),
      username: editForm.username.trim(),
      email: editForm.email.trim(),
      profession: editForm.profession || 'newUser',
    };
    if (editForm.groupId) fields.groupId = editForm.groupId;
    dispatch(updateAdminUserRequest({ userId: editingUser._id, fields }));
    setEditOpen(false);
    setEditingUser(null);
  };

  const handleResetEmail = (user) => {
    if (!user.email) {
      toast.warning(t('admin_noEmailForReset'));
      return;
    }
    dispatch(resetPasswordEmailRequest(user._id));
  };

  const handleBan = (user) => {
    dispatch(toggleBanRequest({ userId: user._id, banned: !user.IsBan }));
  };

  const handleGroupChange = (user, groupId) => {
    if (!groupId) return;
    dispatch(updateUserGroupRequest({ userId: user._id, groupId }));
  };

  const copyPreviewLink = async () => {
    try {
      await navigator.clipboard.writeText(previewLink);
      toast.success(t('admin_linkCopied'));
    } catch (e) {
      toast.error(t('admin_copyFailed'));
    }
  };

  return (
    <Container fluid className="dashboard-page has-fab px-3 px-md-4 py-4">
      <Row className="mb-4">
        <Col xs={12}>
          <Card className="dashboard-header-card border-0 shadow-sm">
            <CardBody className="d-flex flex-wrap justify-content-between align-items-center p-4 gap-3">
              <div>
                <h1 className="display-6 fw-bold text-primary mb-1">
                  <FontAwesomeIcon icon={faUsers} className="me-2" />
                  {t('admin_title')}
                </h1>
                <p className="text-muted mb-0">{t('admin_subtitle')}</p>
              </div>
              <div className="header-actions d-none d-md-flex">
                <Button color="primary" className="btn-custom" onClick={() => { setCreateForm(emptyCreateForm); setCreateOpen(true); }}>
                  <FontAwesomeIcon icon={faPlus} className="me-2" />
                  {t('admin_createUser')}
                </Button>
              </div>
            </CardBody>
          </Card>
        </Col>
      </Row>

      {previewLink && (
        <Row className="mb-3">
          <Col xs={12}>
            <div className="alert d-flex flex-wrap align-items-center gap-2 mb-0">
              <FontAwesomeIcon icon={faKey} className="text-primary" />
              <span className="small flex-grow-1">{t('admin_resetLinkDevHint')}</span>
              <input
                className="form-control"
                style={{ maxWidth: 480 }}
                readOnly
                value={previewLink}
                onFocus={(e) => e.target.select()}
              />
              <Button size="sm" color="primary" onClick={copyPreviewLink}>
                <FontAwesomeIcon icon={faCopy} className="me-1" />
                {t('admin_copyLink')}
              </Button>
              <Button size="sm" color="light" onClick={() => setPreviewLink('')} aria-label={t('close')}>
                <FontAwesomeIcon icon={faXmark} />
              </Button>
            </div>
          </Col>
        </Row>
      )}

      <Row>
        <Col xs={12}>
          <Card className="border-0 shadow-sm">
            <CardBody className="p-0">
              {loading && users === null ? (
                <div className="p-5 d-flex justify-content-center">
                  <Spinner />
                </div>
              ) : (
                <div className="table-responsive table-scroll-wide">
                  <Table className="align-middle mb-0">
                    <thead>
                      <tr>
                        <th>{t('admin_colUser')}</th>
                        <th>{t('admin_colEmail')}</th>
                        <th>{t('admin_colProfession')}</th>
                        <th>{t('admin_colGroup')}</th>
                        <th>{t('admin_colStatus')}</th>
                        <th>{t('admin_colCreated')}</th>
                        <th className="text-end">{t('admin_colActions')}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {pagedUsers.map((user) => {
                        const banned = !!user.IsBan;
                        const isSelf = user._id === account._id;
                        return (
                          <tr key={user._id}>
                            <td>
                              <div className="d-flex align-items-center gap-2">
                                <span className="userAvatar">{getInitials(user.fullName)}</span>
                                <div>
                                  <div className="fw-semibold">{user.fullName}</div>
                                  <small className="text-muted">@{user.username}</small>
                                </div>
                              </div>
                            </td>
                            <td>
                              {user.email ? (
                                <span>{user.email}</span>
                              ) : (
                                <span className="text-muted small">{t('admin_noEmail')}</span>
                              )}
                            </td>
                            <td>{user.profession || '—'}</td>
                            <td style={{ minWidth: 170 }}>
                              <Input
                                type="select"
                                bsSize="sm"
                                value={groupIdOf(user) || ''}
                                onChange={(e) => handleGroupChange(user, e.target.value)}
                                aria-label={t('admin_colGroup')}
                              >
                                <option value="" disabled>{t('admin_selectGroup')}</option>
                                {(groups || []).map((group) => (
                                  <option key={group._id} value={group._id}>{group.lib}</option>
                                ))}
                              </Input>
                              <small className="text-muted d-block mt-1">{groupLabel(user)}</small>
                            </td>
                            <td>
                              {banned ? (
                                <span className="badge bg-danger">{t('admin_statusBanned')}</span>
                              ) : (
                                <span className="badge bg-success">{t('admin_statusActive')}</span>
                              )}
                            </td>
                            <td>
                              <small className="text-muted">
                                {user.createdAt ? moment(user.createdAt).format('DD/MM/YYYY') : '—'}
                              </small>
                            </td>
                            <td className="text-end">
                              <div className="d-inline-flex gap-1 flex-wrap justify-content-end">
                                <Button
                                  size="sm"
                                  color="light"
                                  title={t('edit')}
                                  aria-label={t('edit')}
                                  onClick={() => openEdit(user)}
                                >
                                  <FontAwesomeIcon icon={faPenToSquare} />
                                </Button>
                                {!isSelf && (
                                  <ConfirmDeleteButton deleteFunction={deleteUserRequest} data={user._id} />
                                )}
                                <Button
                                  size="sm"
                                  color="outline-primary"
                                  title={user.email ? t('admin_resetPasswordEmail') : t('admin_noEmailForReset')}
                                  aria-label={t('admin_resetPasswordEmail')}
                                  disabled={!user.email}
                                  onClick={() => handleResetEmail(user)}
                                >
                                  <FontAwesomeIcon icon={faEnvelope} />
                                </Button>
                                <Button
                                  size="sm"
                                  color={banned ? 'outline-success' : 'outline-danger'}
                                  title={banned ? t('admin_unban') : t('admin_ban')}
                                  aria-label={banned ? t('admin_unban') : t('admin_ban')}
                                  disabled={isSelf}
                                  onClick={() => handleBan(user)}
                                >
                                  <FontAwesomeIcon icon={banned ? faCheck : faBan} />
                                </Button>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                      {(!users || users.length === 0) && (
                        <tr>
                          <td colSpan={7} className="text-center text-muted py-4">
                            {loading ? t('loading') : t('admin_noUsers')}
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </Table>
                </div>
              )}
              {userList.length > 0 && (
                <Pagination
                  pageIndex={pageIndex}
                  pageCount={pageCount}
                  totalItems={userList.length}
                  pageSize={pageSize}
                  onPageChange={setPageIndex}
                  onPageSizeChange={(size) => { setPageSize(size); setPageIndex(0); }}
                />
              )}
            </CardBody>
          </Card>
        </Col>
      </Row>

      {/* Create user modal */}
      <Modal isOpen={createOpen} toggle={() => setCreateOpen(false)}>
        <ModalHeader toggle={() => setCreateOpen(false)}>{t('admin_createUser')}</ModalHeader>
        <ModalBody>
          <FormGroup>
            <Label>{t('admin_fullName')} *</Label>
            <Input value={createForm.fullName} onChange={(e) => setCreateForm({ ...createForm, fullName: e.target.value })} placeholder="Jean Dupont" />
          </FormGroup>
          <FormGroup>
            <Label>{t('admin_username')} *</Label>
            <Input value={createForm.username} onChange={(e) => setCreateForm({ ...createForm, username: e.target.value })} placeholder="jdupont" />
          </FormGroup>
          <FormGroup>
            <Label>{t('admin_colEmail')}</Label>
            <Input type="email" value={createForm.email} onChange={(e) => setCreateForm({ ...createForm, email: e.target.value })} placeholder="jean.dupont@example.com" />
          </FormGroup>
          <FormGroup>
            <Label>{t('admin_password')} *</Label>
            <Input type="password" value={createForm.password} onChange={(e) => setCreateForm({ ...createForm, password: e.target.value })} placeholder={t('admin_passwordMin')} />
          </FormGroup>
          <FormGroup>
            <Label>{t('admin_colProfession')}</Label>
            <Input value={createForm.profession} onChange={(e) => setCreateForm({ ...createForm, profession: e.target.value })} placeholder="newUser" />
          </FormGroup>
          <FormGroup>
            <Label>{t('admin_colGroup')}</Label>
            <Input type="select" value={createForm.groupId} onChange={(e) => setCreateForm({ ...createForm, groupId: e.target.value })}>
              <option value="">{t('admin_defaultGroup')}</option>
              {(groups || []).map((group) => (
                <option key={group._id} value={group._id}>{group.lib}</option>
              ))}
            </Input>
          </FormGroup>
        </ModalBody>
        <ModalFooter>
          <Button color="secondary" onClick={() => setCreateOpen(false)}>{t('cancel')}</Button>
          <Button color="primary" onClick={handleCreate}>{t('admin_create')}</Button>
        </ModalFooter>
      </Modal>

      {/* Edit user modal */}
      <Modal isOpen={editOpen} toggle={() => setEditOpen(false)}>
        <ModalHeader toggle={() => setEditOpen(false)}>{t('admin_editUser')}</ModalHeader>
        <ModalBody>
          <FormGroup>
            <Label>{t('admin_fullName')} *</Label>
            <Input value={editForm.fullName} onChange={(e) => setEditForm({ ...editForm, fullName: e.target.value })} />
          </FormGroup>
          <FormGroup>
            <Label>{t('admin_username')} *</Label>
            <Input value={editForm.username} onChange={(e) => setEditForm({ ...editForm, username: e.target.value })} />
          </FormGroup>
          <FormGroup>
            <Label>{t('admin_colEmail')}</Label>
            <Input type="email" value={editForm.email} onChange={(e) => setEditForm({ ...editForm, email: e.target.value })} placeholder="jean.dupont@example.com" />
          </FormGroup>
          <FormGroup>
            <Label>{t('admin_colProfession')}</Label>
            <Input value={editForm.profession} onChange={(e) => setEditForm({ ...editForm, profession: e.target.value })} />
          </FormGroup>
          <FormGroup>
            <Label>{t('admin_colGroup')}</Label>
            <Input type="select" value={editForm.groupId} onChange={(e) => setEditForm({ ...editForm, groupId: e.target.value })}>
              <option value="">{t('admin_noGroup')}</option>
              {(groups || []).map((group) => (
                <option key={group._id} value={group._id}>{group.lib}</option>
              ))}
            </Input>
          </FormGroup>
        </ModalBody>
        <ModalFooter>
          <Button color="secondary" onClick={() => setEditOpen(false)}>{t('cancel')}</Button>
          <Button color="primary" onClick={handleEditSave}>{t('save')}</Button>
        </ModalFooter>
      </Modal>

      <FloatingActionMenu
        items={[
          {
            key: 'create-user',
            label: t('admin_createUser'),
            icon: faPlus,
            onClick: () => { setCreateForm(emptyCreateForm); setCreateOpen(true); },
          },
        ]}
      />
    </Container>
  );
}
