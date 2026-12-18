---
title: 【IT技術の知見】AWS CLI
description: AWS CLIの知見を記録しています。
tags:
  - "3大クラウド"
  - "AWS"
---

# AWS CLI

## はじめに

本サイトにつきまして、[【IT技術の知見】はじめに - 俺の技術ノート](https://hiroki-it.github.io/tech-notebook/) をご認識のほど宜しくお願いいたします。

<br>

## 01. 概要

AWS リソースをコマンドラインから操作し、スクリプトで操作を自動化できるツールである。

> - [What is the AWS Command Line Interface? - AWS Command Line Interface](https://docs.aws.amazon.com/cli/latest/userguide/cli-chap-welcome.html)

<br>

## 02. 仕組み

### AWS リソースの連携例

AWS CLIでは、AWS STSでIAMロールの一時認証情報を取得し、ロールに付与された権限でAmazon S3のオブジェクトを取得できる。

```mermaid
flowchart LR
    n1("AWS STS")
    n2("AWS IAM")
    n3("Amazon S3")

    n1 <-->|AssumeRole で指定されたロールの一時認証情報を発行する| n2
    n2 <-->|一時認証情報によるオブジェクト取得を許可する| n3
```

## 03. セットアップ

### AWS CLI の初期設定

#### ▼ configure

##### ▼ configure

資格情報を設定する。

OS によって、資格情報ファイルの配置場所が異なる。

```bash
$ aws configure
```

##### ▼ --profile

プロファイルを新しく作成する。

```bash
$ aws configure --profile <プロファイル名>

AWS Access Key ID [None]: <アクセスキーID>
AWS Secret Access Key [None]: <シークレットアクセスキー>
Default region name [None]: <リージョン名>
Default output format [None]: <アウトプット形式>
```

> - [AWS CLIの設定切替方法と、AWS_DEFAULT_PROFILEとAWS_PROFILEの違いについて #aws-cli - Qiita](https://qiita.com/shonansurvivors/items/1fb53a2d3b8dddab6629#%E3%83%97%E3%83%AD%E3%83%95%E3%82%A1%E3%82%A4%E3%83%AB%E3%81%AE%E4%BD%9C%E6%88%90)

<br>

#### ▼ list

##### ▼ list とは

現在設定されている資格情報を取得する。

```bash
$ aws configure list
```

<br>

#### ▼ set

##### ▼ set とは

資格情報の特定の項目を設定する。

```bash
$ aws configure set <資格情報の項目>
```

アクセスキーID を設定する。

```bash
$ aws configure set aws_access_key_id "<アクセスキーID>"
```

シークレットアクセスキーを設定する。

```bash
$ aws configure set aws_secret_access_key "<シークレットアクセスキー>"
```

リージョンを設定する。

『`aws_region`』ではなく『`aws_default_region`』であることに注意する。

```bash
$ aws configure set aws_default_region "<リージョン名>"
```

<br>

## 04. プロファイルの設定ファイル

### `~/.aws/confidentials` ファイル

#### ▼ `~/.aws/confidentials` ファイルとは

資格情報を設定する。

Linux や Unix の場合は、`$HOME/.aws/<資格情報ファイル名>` に配置される。

また、Windows の場合は、`%USERPROFILE%\.aws\<資格情報ファイル名>` に配置される。

#### ▼ aws_access_key_id

AWS CLI を実行するアカウントのアクセスキーID を設定する。

`config` ファイルに設定できるが、`confidentials` ファイルへの設定が推奨である。

```ini
[default]
aws_access_key_id = *****
```

> - [Configuration and credential file settings in the AWS CLI - AWS Command Line Interface](https://docs.aws.amazon.com/cli/latest/userguide/cli-configure-files.html#cli-configure-files-settings)

#### ▼ aws_secret_access_key

AWS CLI を実行するアカウントのシークレットアクセスキーID を設定する。

`config` ファイルに設定できるが、`confidentials` ファイルへの設定が推奨である。

```ini
[default]
aws_secret_access_key = *****
```

> - [Configuration and credential file settings in the AWS CLI - AWS Command Line Interface](https://docs.aws.amazon.com/cli/latest/userguide/cli-configure-files.html#cli-configure-files-settings)

#### ▼ aws_session_token

認証で補助的に使用するセッショントークン値を設定する。

`config` ファイルに設定できるが、`confidentials` ファイルへの設定が推奨である。

```ini
[default]
aws_session_token = *****
```

> - [Configuration and credential file settings in the AWS CLI - AWS Command Line Interface](https://docs.aws.amazon.com/cli/latest/userguide/cli-configure-files.html#cli-configure-files-settings)

<br>

### `~/.aws/config` ファイル

#### ▼ output

AWS CLI の返却値のデータ形式を設定する。

```ini
[default]
output = json
```

> - [Configuration and credential file settings in the AWS CLI - AWS Command Line Interface](https://docs.aws.amazon.com/cli/latest/userguide/cli-configure-files.html#cli-configure-files-settings)

#### ▼ region

AWS CLI で操作する AWS リソースのリージョンを設定する。

```ini
[default]
region = ap-northeast-1
```

> - [Configuration and credential file settings in the AWS CLI - AWS Command Line Interface](https://docs.aws.amazon.com/cli/latest/userguide/cli-configure-files.html#cli-configure-files-settings)

#### ▼ role_arn

AWS CLI の実行で、AWS IAM ユーザーに委譲する AWS IAM ロールを設定する。

```ini
[profile foo]
role_arn = arn:aws:iam::<AWSアカウントID>:role/foo-role
```

> - [Configuration and credential file settings in the AWS CLI - AWS Command Line Interface](https://docs.aws.amazon.com/cli/latest/userguide/cli-configure-files.html#cli-configure-files-settings)

#### ▼ role_session_name

AWS IAM ロールの委譲後の AWS IAM ユーザーの一時的な名前を設定する。

```ini
[profile foo]
role_session_name = hiroki.hasegawa
```

> - [Configuration and credential file settings in the AWS CLI - AWS Command Line Interface](https://docs.aws.amazon.com/cli/latest/userguide/cli-configure-files.html#cli-configure-files-settings)

#### ▼ source_profile

AWS IAM ロールの委譲先の AWS IAM ユーザーのプロファイル名を設定する。

```ini
[profile foo]
source_profile = default
```

> - [Configuration and credential file settings in the AWS CLI - AWS Command Line Interface](https://docs.aws.amazon.com/cli/latest/userguide/cli-configure-files.html#cli-configure-files-settings)

<br>

## 05. 環境変数による設定

### AWS_ACCESS_KEY_ID

現在のターミナルで使用するアクセスキーID を設定する。

```bash
$ export AWS_ACCESS_KEY_ID=<アクセスキーID>
```

<br>

### AWS_DEFAULT_PROFILE

現在のターミナルで使用するプロファイルを設定する。

`AWS_PROFILE` 変数よりも優先される。

```bash
$ export AWS_DEFAULT_PROFILE=default
```

> - [AWS CLIの設定切替方法と、AWS_DEFAULT_PROFILEとAWS_PROFILEの違いについて #aws-cli - Qiita](https://qiita.com/shonansurvivors/items/1fb53a2d3b8dddab6629#aws_default_profile%E3%81%A8aws_profile%E3%81%AE%E9%81%95%E3%81%84)

<br>

### AWS_DEFAULT_REGION

現在のターミナルで使用するリージョンを設定する。

『`AWS_REGION`』ではなく『`AWS_DEFAULT_REGION`』であることに注意する。

```bash
$ export AWS_DEFAULT_REGION=ap-northeast-1
```

<br>

### AWS_PROFILE

現在のターミナルで使用するプロファイルを設定する。

```bash
$ export AWS_PROFILE=foo-profile
```

> - [AWS CLIの設定切替方法と、AWS_DEFAULT_PROFILEとAWS_PROFILEの違いについて #aws-cli - Qiita](https://qiita.com/shonansurvivors/items/1fb53a2d3b8dddab6629#aws_default_profile%E3%81%A8aws_profile%E3%81%AE%E9%81%95%E3%81%84)

<br>

### AWS_SECRET_ACCESS_KEY

現在のターミナルで使用するシークレットアクセスキーを設定する。

```bash
$ export AWS_SECRET_ACCESS_KEY=<シークレットアクセスキー>
```

<br>

### AWS_SESSION_TOKEN

現在のターミナルで使用するセッショントークンを設定する。

AWS STS で発行された一時的な資格情報に含まれ、この資格情報を使用するときに、アクセスキーID とシークレットアクセスキーと合わせて必要になる。

```bash
$ export AWS_SESSION_TOKEN=<セッショントークン>
```

<br>

## 06. 返却データの出力制御

### 形式系

#### ▼ 形式系とは

返却されるデータの形式を設定できる。

> - [Setting the output format in the AWS CLI - AWS Command Line Interface](https://docs.aws.amazon.com/cli/latest/userguide/cli-usage-output-format.html)

#### ▼ json

`json` 形式で取得する。

```bash
$ aws iam list-users --output json > data.json
```

#### ▼ yaml

`yaml` 形式で取得する。

```bash
$ aws iam list-users --output yaml > data.yaml
```

#### ▼ text

タブ切り形式で取得する。

表計算ソフトで扱いやすい。

```bash
$ aws iam list-users --output text > data.tsv
```

<br>

### ページ分割系

#### ▼ ページ分割系とは

返却されるデータのページングを設定できる。

> - [Using the pagination options in the AWS CLI - AWS Command Line Interface](https://docs.aws.amazon.com/cli/latest/userguide/cli-usage-pagination.html)

#### ▼ --max-items

取得する項目の最大数を設定する。

```bash
$ aws iam list-users --max-items 100
```

#### ▼ --no-paginate

ページングを無効化する。

```bash
$ aws iam list-users --no-paginate
```

#### ▼ --page-size

ページ当たりで取得する項目数を設定する。

```bash
$ aws iam list-users --page-size 10
```

<br>

### API 側のフィルタリング系

#### ▼ API 側のフィルタリング系とは

AWS リソースの API 側でフィルタリングし、実際に取得するデータを制御できる。

AWS リソースごとに専用のオプションがある。

代わりに、`jq` コマンドの `select()` 関数を使用してもよい。

> - [Filtering output in the AWS CLI - AWS Command Line Interface](https://docs.aws.amazon.com/cli/latest/userguide/cli-usage-filter.html#cli-usage-filter-server-side)

#### ▼ --filter

Amazon SES、AWS Cost Explorer など

#### ▼ --filters

Amazon EC2、AWS AutoScaling、Amazon RDS など

```bash
# 特定のタグ値のデータのみを取得する。『tag:』のつけ忘れに注意する。
$ aws ec2 describe-instances --filters "Name=tag:<タグ名>,Values=<タグ値>"
```

#### ▼ filter の文字を含む独自のオプション

AWS DynamoDB など

#### ▼ --include

AWS Certificate Manager など

<br>

### コマンド実行側のフィルタリング系

#### ▼ コマンド実行側のフィルタリング系とは

コマンド実行側でフィルタリングし、取得するキーや値を制御できる。

代わりに、`jq` コマンドのパスを使用してもよい。

#### ▼ --query

```bash
# 全てのキーと値を取得する。
$ aws ec2 describe-instances --query "Reservations[*]"
```

```bash
# 最初のインデックスキーのみを取得する。
$ aws ec2 describe-instances --query "Reservations[0]"
```

```bash
# 特定のタグ値のデータのみを取得し、そのデータのインスタンスIDのみを取得する。
$ aws ec2 describe-instances \
    --filters "Name=tag:<タグ名>,Values=<タグ値>" \
    --query "Reservations[*].Instances[*].InstanceId"

# 特定のタグ値のデータのみを取得し、そのデータのセキュリティグループのIDのみを取得する。
$ aws ec2 describe-instances \
    --filters "Name=tag:<タグ名>,Values=<タグ値>" \
    --query "SecurityGroups[*].GroupId"
```

> - [Filtering output in the AWS CLI - AWS Command Line Interface](https://docs.aws.amazon.com/cli/latest/userguide/cli-usage-filter.html#cli-usage-filter-client-side-output)

<br>

## 07. AWS リソースの操作

### グローバルオプション

#### ▼ --region

リージョンを指定して、コマンドを実行する。

資格情報ファイルや環境変数を変更する手間が省ける。

<br>

### Amazon CloudWatch

#### ▼ describe-alarms

アラームの情報を取得する。

```bash
$ aws cloudwatch describe-alarms --alarm-names <アラーム名>
```

#### ▼ set-alarm-state

Amazon CloudWatch アラームの状態を変更する。

アラームをテストできる。

```bash
$ aws cloudwatch set-alarm-state \
    --alarm-name "prd-foo-alarm" \
    --state-value ALARM \
    --state-reason "アラート!!"
```

```bash
$ aws cloudwatch set-alarm-state \
    --alarm-name "prd-foo-alarm" \
    --state-value OK \
    --state-reason "大丈夫です!!"
```

#### ▼ get-metric-statistics

すべてのロググループに対して、一日当たりの収集サイズを `start-time` から `end-time` の間で取得する。

`--dimensions` オプションを使用して、特定のディメンション (ロググループ) を対象に集計できる (ただし、やってみたけどうまくいかず) 。

```bash
$ aws cloudwatch get-metric-statistics \
    --namespace AWS/Logs \
    --metric-name IncomingBy*** \
    --start-time "2021-08-01T00:00:00" \
    --end-time "2021-08-31T23:59:59" \
    --period 86400 \
    --statistics Sum \
      | jq -r ".Datapoints[] | [.Timestamp, .Sum] | @csv" | sort
```

> - [get-metric-statistics — AWS CLI 2.37.9 Command Reference](https://docs.aws.amazon.com/cli/latest/reference/cloudwatch/get-metric-statistics.html)

<br>

### AWS CodeDeploy

#### ▼ register-on-premises-instance

オンプレミスのサーバーを CodeDeploy のデプロイ先として設定する。

```bash
$ aws deploy register-on-premises-instance \
    --region ap-northeast-1 \
    --instance-name foo-on-premises-instance \
    --iam_session_arn <AWS IAM Session ARN>
```

<br>

### Amazon EC2

#### ▼ describe-instances

Amazon EC2 の情報を取得する。

ローカル PC から踏み台サーバー (Amazon EC2) を経由して Amazon Aurora に接続する場合、Amazon EC2 のインスタンス ID を取得したいときに役立つ。

```bash
$ aws ec2 describe-instances \
    --filters "Name=tag:Name,Values=<Amazon EC2名>" \
    --query "Reservations[].Instances[].InstanceId" \
    --output text
```

<br>

### Amazon ECR

#### ▼ get-login-password

一時的に有効なパスワード取得する。

`aws ecr get-login --no-include-email` コマンドを使用することは非推奨である。

```bash
$ aws ecr get-login-password --region ap-northeast-1
```

> - [AWS CLIでECRにログインする時はget-loginではなくget-login-passwordを使おう #Docker - Qiita](https://qiita.com/hayao_k/items/3e4c822425b7b72e7fd0)

<br>

### Amazon EKS

#### ▼ update-addon

コンフリクトで Amazon EKS アドオンの設定を更新できない場合に、変更できるようにする。

```bash
$ aws eks update-addon --cluster-name foo-cluster \
    --addon-name <アドオン名> \
    --addon-version v1.14.1-eksbuild.1 \
    --resolve-conflicts PRESERVE
```

<br>

### AWS IAM

#### ▼ update-user

ユーザー名は、コンソール画面から変更できず、コマンドで変更する必要がある。

```bash
$ aws iam update-user \
    --user-name <現行のユーザー名> \
    --new-user-name <新しいユーザー名>
```

<br>

### AWS Resource Groups

#### ▼ get-resources

AWS リソースがリソースグループで管理されている場合、特定のタグを持つ AWS リソースを取得する。

```bash
$ aws resourcegroupstaggingapi get-resources \
    --tag-filters Key=<タグ名>,Values=<タグ値>
```

> - [\[アップデート\] タグ好き必見！リソースグループタグ付け API で ARN リストに基づいたタグ取得ができるようになりました \| DevelopersIO](https://dev.classmethod.jp/articles/resource-groups-tagging-api-launches-resourcearnlist-parameter-getresources-operation/)

AWS リソースの種類 (ec2、alb など) を指定して、特定の AWS リソースのみを取得できる。

```bash
$ aws resourcegroupstaggingapi get-resources \
    --resource-type-filters <AWSリソースの種類> \
    --tag-filters Key=<タグ名>,Values=<タグ値>
```

<br>

### Amazon RDS、Amazon Aurora

#### ▼ describe-db-clusters

Amazon EC2 の情報を取得する。

ローカル PC から踏み台サーバー (Amazon EC2) を経由して Amazon Aurora に接続する場合、Amazon Aurora のクラスター名を取得したいときに役立つ。

```bash
$ aws rds describe-db-clusters \
    --db-cluster-identifier <Amazon Auroraのクラスター名> \
    --query "DBClusters[0].ReaderEndpoint" --output text
```

<br>

### Amazon S3

#### ▼ ls

指定したバケット内のファイル名を取得する。

```bash
$ aws s3 ls s3://<バケット名>
```

指定したバケット内のファイルサイズを合計する。

```bash
$ aws s3 ls s3://<バケット名> \
    --summarize \
    --recursive \
    --human-readable
```

#### ▼ sync

指定したバケット内のファイルを他のバケットにコピーする。

```bash
$ aws s3 sync s3://<コピー元S3バケット名>/<ディレクトリ名> s3://<コピー先S3バケット名>/<ディレクトリ名> \
    --acl bucket-owner-full-control
```

コピーされる側のバケットのバケットポリシーでアクセスを許可すれば、異なるアカウント間でもコピーできる。

```json
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Effect": "Allow",
      "Principal": {"AWS": "<AWS IAMユーザーのARN>"},
      "Action": "s3:PutObject",
      "Resource": "arn:aws:s3:::foo-bucket/*",
      "Condition": {
        // 完全一致
        "StringEquals": {"s3:x-amz-acl": "bucket-owner-full-control"}
      }
    },
    {
      "Effect": "Allow",
      "Principal": {"AWS": "<AWS IAMユーザーのARN>"},
      "Action": "s3:ListBucket",
      "Resource": "arn:aws:s3:::bar-bucket"
    }
  ]
}
```

<br>

### Amazon SQS

#### ▼ get-queue-url

キューの URL を取得する。

```bash
$ aws sqs get-queue-url --queue-name <キュー名>
```

#### ▼ receive-message

キューに受信リクエストを送信し、メッセージを受信する。

```bash
$ SQS_QUEUE_URL=$(aws sqs get-queue-url --queue-name <キュー名>)

$ aws sqs receive-message --queue-url ${SQS_QUEUE_URL}
```

キューに受信リクエストを送信し、メッセージを受信する。

また、メッセージの内容をファイルに書き出す。

```bash
$ SQS_QUEUE_URL=$(aws sqs get-queue-url --queue-name <キュー名>)

$ aws sqs receive-message --queue-url ${SQS_QUEUE_URL} > receiveOutput.json
```

```json
{
  "Messages": [
    {
      "Body": "<メッセージの内容>",
      "ReceiptHandle": "AQEBUo4y+XVuRSe4jMv0QM6Ob1viUnPbZ64WI01+Kmj6erhv192m80m+wgyob+zBgL4OMT+bps4KR/q5WK+W3tnno6cCFuwKGRM4OQGM9omMkK1F+ZwBC49hbl7UlzqAqcSrHfxyDo5x+xEyrEyL+sFK2MxNV6d0mF+7WxXTboyAu7JxIiKLG6cUlkhWfk3W4/Kghagy5erwRhwTaKtmF+7hw3Y99b55JLFTrZjW+/Jrq9awLCedce0kBQ3d2+7pnlpEcoY42+7T1dRI2s7um+nj5TIUpx2oSd9BWBHCjd8UQjmyye645asrWMAl1VCvHZrHRIG/v3vgq776e1mmi9pGxN96IW1aDZCQ1CSeqTFASe4=",
      "MD5OfBody": "6699d5711c044a109a6aff9fc193aada",
      "MessageId": "*****"
    }
  ]
}
```

<br>

### AWS Secrets Manager

#### ▼ get-secret-value

特定の Secret に格納されている文字列を取得する。

ローカル PC から踏み台サーバー (Amazon EC2) を経由して Amazon Aurora に接続する場合、Amazon Aurora のユーザー名とパスワードを取得したいときに役立つ。

注意点として、出力した文字列はダブルクオーテーションで囲われている。

```bash
# こちらより、後述の --output=text の使用がおすすめである
$ aws secretsmanager get-secret-value \
    --secret-id=<シークレット名> \
    --query=SecretString

# ダブルクオーテーションで囲われている
"..."
```

もし AWS Secrets Manager に JSON ファイルを登録している場合、これを取得するとダブルクオーテーションで囲われてしまっている。

そのため、`--output` オプションで `text` 使用してダブルクオーテーションを削除する必要がある。

```bash
$ aws secretsmanager get-secret-value \
    --secret-id=<シークレット名> \
    --query=SecretString \
    --output=text

# ダブルクオーテーションを除去
{...}
```

> - [get-secret-value — AWS CLI 2.37.9 Command Reference](https://docs.aws.amazon.com/cli/latest/reference/secretsmanager/get-secret-value.html)

<br>

### AWS STS

#### ▼ decode-authorization-message

STS でエンコードされたエラーメッセージをでコードする。

```bash
$ aws sts decode-authorization-message --encoded-message zAc3k...

{
    "DecodedMessage": "{...}"
}
```

> - [AWSのエンコードされたエラーメッセージをデコードして読みやすくするメモ #jq - Qiita](https://qiita.com/chr_shiro_04/items/0e4dac730881a54500fe)

#### ▼ get-caller-identity

一時的な資格情報を取得する。

`~/.aws/cli/cache` ディレクトリ配下に資格情報のキャッシュが作成される。

```bash
$ aws sts get-caller-identity --profile foo
```

<br>

### AWS Systems Manager (新 SSM)

#### ▼ create-activation

サーバー (例：オンプレミスサーバー、エッジデバイス、仮想マシンなど) を AWS Systems Manager で管理するために、ID とコードを発行する。

```bash
$ aws ssm create-activation \
    --default-instance-name foo-vm \
    --iam-role foo-vm-role \
    --region ap-northeast-1 \
    --registration-limit 2
```

発行した ID とコードは、`amazon-ssm-agent` コマンドの実行時に必要となる。

```bash
$ amazon-ssm-agent \
    -register \
    -id "<ID>" \
    -code "<コード>" \
    -region "ap-northeast-1"
```

> - [create-activation — AWS CLI 2.37.9 Command Reference](https://docs.aws.amazon.com/cli/latest/reference/ssm/create-activation.html)
> - [オンプレミス環境のUbuntuをSystems Managerで管理する](<https://zenn.dev/daimatsu/articles/ef1ae49bb7816b#ssm-agent-%E3%82%92%E3%82%A4%E3%83%B3%E3%82%B9%E3%83%88%E3%83%BC%E3%83%AB%E3%81%97%E3%81%A6activation-(ubuntu-arm64)>)
> - [\[AWS Systems Manager\] SSM経由のsshで再度アクティベーションするとどうなるのか試してみました \| DevelopersIO](https://dev.classmethod.jp/articles/aws-systems-manager-reactivation/#toc-5)

#### ▼ get-parameters-by-path

特定のパスで始まるすべての変数をパラメーターストアから取得する。

```bash
# パスのないパラメーターの場合
$ aws ssm get-parameters-by-path --path "/"
```

```json
{
    "Parameters": [
        {
            "Name": "FOO",

            ...
        },
        {
            "Name": "BAR",

            ...
        },
   ]
 }
```

```bash
# 『/FOO』で始まるパラメーターの場合
$ aws ssm get-parameters-by-path --path "/FOO"
```

```json
{
    "Parameters": [
        {
            "Name": "/FOO",

            ...
        },
        {
            "Name": "/FOO/BAR",

            ...
        },
   ]
 }
```

> - [AWS CLIですべてのSSM Parameterを一括取得する \| DevelopersIO](https://dev.classmethod.jp/articles/aws-cli-all-ssm-parameter-get/)

<br>

### Amazon EC2 Security Group

#### ▼ authorize-security-group-ingress

指定したセキュリティグループで、インバウンドルールをまとめて作成する。

```bash
$ aws ec2 authorize-security-group-ingress \
    --group-id sg-***** \
    --security-group-rule-ids sgr-***** sgr-***** sgr-***** sgr-***** \
    --region ap-northeast-1
```

> - [AWS CLI でセキュリティグループを触ってみる \| michimani log](https://michimani.net/post/aws-handle-security-group-via-cli/#%e3%82%a4%e3%83%b3%e3%83%90%e3%82%a6%e3%83%b3%e3%83%89%e3%83%ab%e3%83%bc%e3%83%ab%e3%81%ae%e8%bf%bd%e5%8a%a0%e3%83%bb%e5%89%8a%e9%99%a4)

#### ▼ revoke-security-group-ingress

指定したセキュリティグループで、インバウンドルールをまとめて削除する。

```bash
$ aws ec2 revoke-security-group-ingress \
    --group-id sg-***** \
    --security-group-rule-ids sgr-***** sgr-***** sgr-***** sgr-***** \
    --region ap-northeast-1
```

> - [AWS CLI でセキュリティグループを触ってみる \| michimani log](https://michimani.net/post/aws-handle-security-group-via-cli/#%e3%82%a4%e3%83%b3%e3%83%90%e3%82%a6%e3%83%b3%e3%83%89%e3%83%ab%e3%83%bc%e3%83%ab%e3%81%ae%e8%bf%bd%e5%8a%a0%e3%83%bb%e5%89%8a%e9%99%a4)

<br>

## 08. 認証とリクエスト制限

### SSO

#### ▼ saml2aws

AWS に SSO でログインする。

認証フェーズを外部 (Auth0、GitHub、Keycloak、Zitadel、AWS Cognito、Google Cloud Auth など) に委譲し、AWS では認可フェーズのみを実施する。

追加で MFA を採用している場合は、ワンタイムコードの入力が要求される。

> - [GitHub - Versent/saml2aws: CLI tool which enables you to login and retrieve AWS temporary credentials using a SAML IDP · GitHub](https://github.com/Versent/saml2aws)

**＊実行例＊**

ここでは、IP プロバイダーに Keycloak を使用している。

```bash
$ saml2aws login

Using IdP Account default to access Keycloak https://external.example/api
To use saved password just hit enter.
Username: hiroki.hasegawa
Password: *****

Authenticating as hiroki.hasegawa ...
? Security Token [000000] <MFAワンタイムコード>

Selected role: arn:aws:iam::<AWSアカウントID>:role/foo-role
Requesting AWS credentials using SAML assertion
Saving credentials
Logged in as: arn:aws:sts::<AWSアカウントID>:assumed-role/foo-role/hiroki.hasegawa

Your new access key pair has been stored in the AWS configuration.
Note that it will expire at 2022-01-01 12:00:00 +0900 JST
```

<br>

### リクエスト制限

#### ▼ 送信元 IP に基づく制限

特定の送信元 IP アドレスを制限するポリシーを AWS IAM ユーザーに紐付けることにより、その AWS IAM ユーザーが AWS CLI の実行するときに、社外から実行できないように制限をかけられる。

```json
{
  "Version": "2012-10-17",
  "Statement": {
    "Effect": "Deny",
    "Action": "*",
    "Resource": "*",
    "Condition": {"NotIpAddress": {"aws:SourceIp": ["*.*.*.*/32"]}}
  }
}
```

ポリシーの Deny ステートメントによってアクセスが拒否された場合、エラーメッセージの最後に『`with an explicit deny`』という文言がつく。

```bash
Error: An error occurred (AccessDeniedException) when calling the <アクション名> operation: <AWS IAMユーザー名> is not authorized to perform: <アクション名> on resource: <リソースARN> with an explicit deny
```

<br>
