"""钱包冻结金额非负约束

Revision ID: 0003
Revises: 0002
Create Date: 2026-11-30

"""
from alembic import op

# revision identifiers, used by Alembic.
revision = "0003"
down_revision = "0002"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.create_check_constraint("ck_wallet_frozen_nonneg", "wallet", "frozen >= 0")


def downgrade() -> None:
    op.drop_constraint("ck_wallet_frozen_nonneg", "wallet", type_="check")
