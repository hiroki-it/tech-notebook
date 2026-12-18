---
title: 【IT技術の知見】FireLens
description: FireLensの知見を記録しています。
tags:
  - "3大クラウド"
  - "AWS"
  - "AWSリソース"
---

# FireLens

## はじめに

本サイトにつきまして、[【IT技術の知見】はじめに - 俺の技術ノート](https://hiroki-it.github.io/tech-notebook/) をご認識のほど宜しくお願いいたします。

<br>

## 01. 概要

Fluent Bit や Fluentd を使用し、Amazon ECS のコンテナログを AWS サービスや外部のログ基盤に転送する機能である。

> - [Send Amazon ECS logs to an AWS service or AWS Partner - Amazon Elastic Container Service](https://docs.aws.amazon.com/AmazonECS/latest/developerguide/using_firelens.html)

<br>

## 02. 仕組み

### AWS リソースの連携例

Amazon ECSのタスクは、FireLensを使ってコンテナのログをAmazon CloudWatch Logsのロググループへ転送できる。

```mermaid
flowchart LR
    n1("Amazon ECS")
    n2("Amazon CloudWatch")

    n1 <-->|FireLens でコンテナログを転送する| n2
```

### アーキテクチャ

![fluent-bit_aws-firelens](https://raw.githubusercontent.com/hiroki-it/tech-notebook-images/master/images/cloud_computing/fluent-bit_aws-firelens.png)

1. awsfirelens ドライバーは Fluentd ログドライバーをラッピングしたものであり、ログを FireLens コンテナに送信する。Fluentd ログドライバーについては、以下のリンクを参考にせよ。

2. FireLens コンテナは、これを受信する。

3. コンテナ内で稼働する FluentBit のログパイプラインの INPUT に渡され、FluentBit はログを処理する。FireLens コンテナのパイプラインでは、ログは『`<コンテナ名>-firelens-<Amazon ECSタスクID>`』というタグ名で処理されている。

   ```yaml
   # 本来、改行はないが、わかりやすいように改行している。
   # <コンテナ名>-firelens-<Amazon ECS タスク ID>
   [0] foo-firelens-*****: [
       *****,
       {
           "log"=>"127.0.0.1 -  01/01/2022:0:00:00 +0000 "GET /index.php" 200",
           "container_id"=>"*****",
           "container_name"=>"foo",
           "source"=>"stderr"
       }
   ]
   ```

4. OUTPUT に渡され、FluentBit は指定した外部にログをルーティングする。

> - [詳解 FireLens – Amazon ECS タスクで高度なログルーティングを実現する機能を深く知る \| Amazon Web Services ブログ](https://aws.amazon.com/jp/blogs/news/under-the-hood-firelens-for-amazon-ecs-tasks/)
> - https://docs.docker.com/config/containers/logging/fluentd/

### FireLens コンテナ

AWS が提供する FluentBit イメージによって作成されるコンテナである。

サイドカーパターンで FluentBit を採用したい場合に、FireLens を採用する。

FireLens コンテナでは、FluentBit がログルーティングプロセスとして稼働する。

FireLens コンテナを使用せずにユーザー定義のコンテナを作成して稼働できる。ただ、FireLens コンテナを使用すれば、主要なセットアップがされているため、より簡単な設定で FluentBit を使用できる。

> - [詳解 FireLens – Amazon ECS タスクで高度なログルーティングを実現する機能を深く知る \| Amazon Web Services ブログ](https://aws.amazon.com/jp/blogs/news/under-the-hood-firelens-for-amazon-ecs-tasks/)
> - https://docs.aws.amazon.com/AmazonECS/latest/userguide/using_firelens.html

<br>

### ログルーティング

#### ▼ サイドカーコンテナとして

Amazon ECS Fargate のサイドカーコンテナとして配置する必要がある。

Fargate からログを送信すると、コンテナ内で稼働する FluentBit がこれを収集し、これを外部にルーティングする。

作成のための実装例については、以下のリンクを参考にせよ。

> - [GitHub - aws-samples/amazon-ecs-firelens-examples: Sample logging architectures for FireLens on Amazon ECS and AWS Fargate. · GitHub](https://github.com/aws-samples/amazon-ecs-firelens-examples)
> - [Firelens の発表 – コンテナログの新たな管理方法 \| Amazon Web Services ブログ](https://aws.amazon.com/jp/blogs/news/announcing-firelens-a-new-way-to-manage-container-logs/)

#### ▼ ログのルーティング先

FluentBit が対応する宛先にログをルーティングできる。

> - https://docs.fluentbit.io/manual/pipeline/outputs

<br>

## 03. セットアップ

### Terraformによる構築

terraform-aws-modules の ECS Service モジュールを使用し、Fluent Bit の FireLens コンテナでアプリケーションログを CloudWatch Logs へ転送するタスク定義を作成する。

サービスは作成せず、作成したタスク定義を既存の ECS クラスターで実行する。

AWS プロバイダーのリージョンは ap-northeast-1 とする。

```terraform
module "application_log_group" {
  source  = "terraform-aws-modules/cloudwatch/aws//modules/log-group"
  version = "6.0.0"

  name              = "/ecs/foo-firelens"
  retention_in_days = 30
}

module "firelens_task" {
  depends_on = [module.application_log_group]

  source  = "terraform-aws-modules/ecs/aws//modules/service"
  version = "7.6.1"

  name                  = "foo-firelens"
  create_service        = false
  create_security_group = false
  cpu                   = 256
  memory                = 512
  container_definitions = {
    log_router = {
      image                  = "public.ecr.aws/aws-observability/aws-for-fluent-bit:stable"
      readonlyRootFilesystem = false
      firelensConfiguration = {
        type = "fluentbit"
      }
    }
    app = {
      image                       = "public.ecr.aws/docker/library/busybox:1.37"
      command                     = ["sh", "-c", "while true; do echo foo; sleep 10; done"]
      enable_cloudwatch_logging   = false
      create_cloudwatch_log_group = false
      logConfiguration = {
        logDriver = "awsfirelens"
        options = {
          Name              = "cloudwatch_logs"
          region            = "ap-northeast-1"
          log_group_name    = "/ecs/foo-firelens"
          log_stream_prefix = "app/"
        }
      }
    }
  }
  tasks_iam_role_statements = [{
    actions   = ["logs:CreateLogStream", "logs:PutLogEvents"]
    resources = ["arn:aws:logs:ap-northeast-1:123456789012:log-group:/ecs/foo-firelens:*"]
  }]
}
```

> - [terraform-aws-modules/cloudwatch/aws//modules/log-group (6.0.0) - Terraform Registry](https://registry.terraform.io/modules/terraform-aws-modules/cloudwatch/aws/6.0.0/submodules/log-group)

> - [terraform-aws-modules/ecs/aws//modules/service (7.6.1) - Terraform Registry](https://registry.terraform.io/modules/terraform-aws-modules/ecs/aws/7.6.1/submodules/service)

<br>

### コンテナイメージとタスク定義の準備

#### ▼ Dockerfile

##### ▼ Amazon ECR パブリックギャラリーを使用する場合

Amazon ECS タスクのコンテナ定義で、Amazon ECR パブリックギャラリーの URL を指定し、Amazon ECR イメージをプルする。

デフォルトで内蔵されている `conf` ファイルの設定をそのまま使用する場合は、こちらを採用する。

> - [AWS for Fluent Bit image repositories for Amazon ECS - Amazon Elastic Container Service](https://docs.aws.amazon.com/AmazonECS/latest/developerguide/firelens-using-fluentbit.html#firelens-image-ecr)

##### ▼ プライベート Amazon ECR リポジトリを使用する場合

あらかじめ、DockerHub から FluentBit イメージをプルするための Dockerfile を作成し、プライベート Amazon ECR リポジトリにコンテナイメージをプッシュしておく。

Amazon ECS タスクのコンテナ定義で、プライベート Amazon ECR リポジトリの URL を指定し、Amazon ECR イメージをプルする。

デフォルトで内蔵されている `conf` ファイルの設定を上書きしたい場合は、こちらを採用する。

```dockerfile
FROM amazon/aws-for-fluent-bit:latest
```

> - [amazon/aws-for-fluent-bit - Docker Image](https://hub.docker.com/r/amazon/aws-for-fluent-bit)
> - [GitHub - aws/aws-for-fluent-bit: The source of the amazon/aws-for-fluent-bit container image · GitHub](https://github.com/aws/aws-for-fluent-bit)
> - [AWS for Fluent Bit image repositories for Amazon ECS - Amazon Elastic Container Service](https://docs.aws.amazon.com/AmazonECS/latest/developerguide/firelens-using-fluentbit.html#firelens-image-dockerhub)

<br>

#### ▼ コンテナ定義

##### ▼ `container_definition.json` ファイル

Amazon ECS タスクのコンテナ定義にて、アプリコンテナと `log_router` コンテナを設定する。

log_router という名前以外を設定できないことに注意する。

```json
[
  {
    "name": "foo",
    "image": "<イメージリポジトリURL>:<バージョンタグ>", // <AWS アカウント ID>.dkr.ecr.ap-northeast-1.amazonaws.com/<イメージリポジトリ名>:latest
    "essential": "false",
    "logConfiguration": {
      // FluentBit の設定は conf ファイルで実行するため、options キーは何も設定しない。
      "logDriver": "awsfirelens"
    }
  },
  {
    // log_router 以外の名前を設定できない
    "name": "log_router",
    "image": "<イメージリポジトリURL>:<バージョンタグ>", // <AWS アカウント ID>.dkr.ecr.ap-northeast-1.amazonaws.com/<イメージリポジトリ名>:latest
    "essential": "false",
    "logConfiguration": {
      // ログドライバー
      "logDriver": "awslogs",
      "options": {
        // FireLens コンテナ自体が Amazon CloudWatch Logs にログアウトプット
        "awslogs-group": "<ログストリーム名>",
        "awslogs-region": "ap-northeast-1",
        "awslogs-stream-prefix": "<ログストリームの接頭辞>"
      }
    },
    "firelensConfiguration": {
      // FireLens コンテナで FluentBit を稼働させる
      "type": "fluentbit",
      "options": {
        "config-file-type": "file",
        // 設定上書きのため読み出し
        "config-file-value": "/fluent-bit/etc/fluent-bit_custom.conf",
        // Amazon ECS の情報を FireLens コンテナに送信するか否か
        "enable-ecs-log-metadata": "true"
      }
    },
    "portMappings": [],
    "memoryReservation": 50,
    "environment": [
      {"name": "DD_ENV", "value": "prd"},
      {"name": "DD_SERVICE", "value": "foo"},
      {"name": "REGION", "value": "ap-northeast-1"}
    ],
    "secrets": [{"name": "DD_API_KEY", "valueFrom": "DD_API_KEY"}]
  }
]
```

##### ▼ `logConfiguration` キーの詳細

<table>
  <thead>
    <tr>
      <th>項目</th>
      <th>説明</th>
    </tr>
  </thead>
  <tbody>
    <tr>
      <td><code>type</code></td>
      <td>メインコンテナから FireLens コンテナにログを送信できるように、ログドライバーのタイプとして『<code>fluentbit</code>』を設定する。</td>
    </tr>
    <tr>
      <td><code>config-file-type</code></td>
      <td>FluentBit の設定ファイルを読み込むために、<code>file</code> とする。</td>
    </tr>
    <tr>
      <td><code>config-file-value</code></td>
      <td><code>options</code> キーにて、ログルーティングを設定できるが、それらは <code>fluent-bit.conf</code> ファイルにも設定できるため、ルーティングの設定はできるだけ <code>fluent-bit.conf</code> ファイルに実装する。FireLens コンテナ自体のログは、Amazon CloudWatch Logs に送信するように設定し、メインコンテナから受信したログは、監視バックエンド (Datadog など) にルーティングする。</td>
    </tr>
    <tr>
      <td><code>enable-ecs-log-metadata</code> (デフォルトで <code>true</code>)</td>
      <td>有効化した場合、Datadog のログコンソールで、例えば以下のようなタグが付けられる。<br><img src="https://raw.githubusercontent.com/hiroki-it/tech-notebook-images/master/images/cloud_computing/ecs-meta-data_true.png" alt="ecs-meta-data_true"><br>反対に無効にした場合、以下のようなタグが付けられる。<br><img src="https://raw.githubusercontent.com/hiroki-it/tech-notebook-images/master/images/cloud_computing/ecs-meta-data_false.png" alt="ecs-meta-data_false"><br>- <a href="https://tech.spacely.co.jp/entry/2020/11/28/173356">https://tech.spacely.co.jp/entry/2020/11/28/173356</a></td>
    </tr>
    <tr>
      <td><code>environment</code>、<code>secrets</code></td>
      <td>コンテナ内の <code>fluent-bit.conf</code> ファイルに変数をアウトプットできるように、コンテナの環境変数に値を設定する。</td>
    </tr>
    <tr>
      <td><code>options</code></td>
      <td>FluentBit の設定ファイルで OUTPUT セクションを定義する代わりに、<code>options</code> キーからも設定できる。</td>
    </tr>
  </tbody>
</table>

> - https://docs.aws.amazon.com/AmazonECS/latest/userguide/firelens-example-taskdefs.html#firelens-example-forward

<br>

## 04. 設定ファイルの構成

aws-for-fluent-bit イメージの `/fluent-bit/etc` ディレクトリにはデフォルトで設定ファイルが用意されている。

追加設定を実行するファイルはここに配置する。

```bash
[root@<コンテナID>:/fluent-bit/etc]$ ls -la

-rw-r--r-- 1 root root  251 Sep  1 17:57 fluent-bit.conf
-rw-r--r-- 1 root root 1564 Sep 27 02:15 fluent-bit_custom.conf # 追加設定用
-rw-r--r-- 1 root root 4664 Sep  1 18:07 parsers.conf
-rw-r--r-- 1 root root  584 Sep  1 18:07 parsers_ambassador.conf
-rw-r--r-- 1 root root  226 Sep  1 18:07 parsers_cinder.conf
-rw-r--r-- 1 root root 2798 Sep  1 18:07 parsers_extra.conf
-rw-r--r-- 1 root root  240 Sep  1 18:07 parsers_java.conf
-rw-r--r-- 1 root root  845 Sep  1 18:07 parsers_mult.conf
-rw-r--r-- 1 root root  291 Sep 27 02:15 parsers_multiline.conf
-rw-r--r-- 1 root root 2954 Sep  1 18:07 parsers_openstack.conf
-rw-r--r-- 1 root root  579 Sep 27 02:15 stream_processor.conf # 追加設定用
```

<br>

## 05. Fluent Bit のログ転送

### `fluent-bit.conf` とは

FireLens コンテナのデフォルトの設定ファイル。

ローカルマシンで FluentBit コンテナを起動した場合と異なる構成になっていることに注意する。

> - [FireLens（Fluent Bit）の設定ファイルをローカル実行時とFireLensで起動したときの違いを見比べてみる \| DevelopersIO](https://dev.classmethod.jp/articles/check-fluent-bit-conf/)

```bash
[INPUT]
    Name tcp
    Listen 127.0.0.1
    Port 8877
    Tag firelens-healthcheck

[INPUT]
    Name forward
    unix_path /var/run/fluent.sock

[INPUT]
    Name forward
    Listen 127.0.0.1
    Port 24224

[FILTER]
    Name record_modifier
    Match *
    Record ecs_cluster sample-test-cluster
    Record ecs_task_arn arn:aws:ecs:ap-northeast-1:123456789012:task/sample-test-cluster/d4efc1a0fdf7441e821a3683836ad69a
    Record ecs_task_definition sample-test-webapp-taskdefinition:15

[OUTPUT]
    Name null
    Match firelens-healthcheck
```

<br>

## 06. カスタム設定の読み込み

### `fluent-bit_custom.conf` ファイルとは

FireLens コンテナにカスタム値を設定する。

コンテナ定義の `config-file-value` キーで指定し、追加設定を実行する。

これにより、FireLens コンテナの `fluent-bit.conf` ファイルに、カスタムファイルを読み込むための INCLUDE 文が挿入される。

> - [FireLens（Fluent Bit）の設定ファイルをローカル実行時とFireLensで起動したときの違いを見比べてみる \| DevelopersIO](https://dev.classmethod.jp/articles/check-fluent-bit-conf/)

```bash
[INPUT]
    Name tcp
    Listen 127.0.0.1
    Port 8877
    Tag firelens-healthcheck

[INPUT]
    Name forward
    unix_path /var/run/fluent.sock

[INPUT]
    Name forward
    Listen 127.0.0.1
    Port 24224

[FILTER]
    Name record_modifier
    Match *
    Record ecs_cluster prd-foo-ecs-cluster
    Record ecs_task_arn arn:aws:ecs:ap-northeast-1:<AWSアカウントID>:task/prd-foo-ecs-cluster/*****
    Record ecs_task_definition prd-foo-ecs-task-definition:1

# fluent-bit.confファイルに、カスタムファイルを読み込むためのINCLUDE文が挿入される。
@INCLUDE /fluent-bit/etc/fluent-bit_custom.conf

[OUTPUT]
    Name laravel
    Match laravel-firelens*

[OUTPUT]
    Name nginx
    Match nginx-firelens*
```

### INPUT セクション

標準出力/標準エラー出力に出力されたログをそのままインプットするために、FireLens コンテナでは forward プラグインを設定する必要がある。

ただし、デフォルトの設定ファイルには、INPUT がすでに定義されているため、`fluent-bit_custom.conf` ファイルでは INPUT を定義しなくても問題ない。

```bash
[INPUT]
    Name        forward
    Listen      0.0.0.0
    Port        24224

[OUTPUT]
    Name cloudwatch
    Match **
    region us-east-1
    log_group_name fluent-bit-cloudwatch
    log_stream_prefix from-fluent-bit-
    auto_create_group true
```

> - [aws-for-fluent-bit/fluent-bit.conf at mainline · aws/aws-for-fluent-bit · GitHub](https://github.com/aws/aws-for-fluent-bit/blob/mainline/fluent-bit.conf)

### OUTPUT セクションとプラグイン

AWS や Datadog にルーティングするための設定が必要である。

もし `fluent-bit_custom.conf` ファイルで OUTPUT セクションを設定した場合は、awsfirelens ログドライバーの `options` キーは何も設定する必要がない。

```yaml
"logConfiguration": {
	"logDriver": "awsfirelens",
}
```

ファイルで設定する代わりに、`options` キーで OUTPUT セクションを設定もできる。

```yaml
"logConfiguration": {
	"logDriver": "awsfirelens",
	"options": {
	   "Name": "datadog",
	   "Host": "http-intake.logs.datadoghq.com",
	   "TLS": "on",
	   "apikey": "<DATADOG_API_KEY>",
	   "dd_service": "prd-foo",
	   "dd_source": "prd-foo",
	   "dd_tags": "env:prd-foo",
	   "provider": "ecs"
   }
}
```

AWS から提供されているベースイメージには、AWS リソースにログをルーティングするための OUTPUT プラグインがすでに含まれている。

補足として、datadog プラグインは FluentBit 自体にインストール済みである。

Amazon ECR パブリックギャラリーからプルしたコンテナイメージをそのまま使用する場合と、プライベート Amazon ECR リポジトリで再管理してから使用する場合がある。

```bash
[root@<コンテナID>:/fluent-bit]$ ls -la

-rw-r--r-- 1 root root 26624256 Sep  1 18:04 cloudwatch.so # 執筆時点 (2023/05/29) でcloudwatch_logsプラグインという名前に変わった模様
-rw-r--r-- 1 root root 26032656 Sep  1 18:04 firehose.so   # kinesis_firehoseプラグイン
-rw-r--r-- 1 root root 30016544 Sep  1 18:03 kinesis.so    # kinesis_streamsプラグイン
...
```

> - [AWS for Fluent Bit image repositories for Amazon ECS - Amazon Elastic Container Service](https://docs.aws.amazon.com/AmazonECS/latest/developerguide/firelens-using-fluentbit.html)
> - [aws-for-fluent-bit/examples/fluent-bit/systems-manager-ec2/plugins.conf at mainline · aws/aws-for-fluent-bit · GitHub](https://github.com/aws/aws-for-fluent-bit/blob/mainline/examples/fluent-bit/systems-manager-ec2/plugins.conf)
> - [FireLens（Fluent Bit）CloudWatch Logsの新プラグインを使ったログストリーム作成方法 \| DevelopersIO](https://dev.classmethod.jp/articles/fluent-bit-used-cloudwatch-logs-new-plugin/#toc-4)

<br>

## 07. ログのパース

### `parser.conf` ファイルとは

FireLens コンテナで処理中のログについて、キーの値を修正したい場合、`parser.conf` ファイルで PARSER セクションを設定する必要がある。

### PARSER セクション

Amazon ECS が送信したログ

Amazon ECS のプラットフォームバージョンが `v1.3.0` のとき、メタデータの DockerName は『`/ecs-<Amazon ECSタスク定義名>-<リビジョン>-<コンテナ名>-<通し番号>`』になる (例：`/ecs-foo-task-definition-1-bar-123456789`) 。

これを `v1.4.0` にアップグレードすればコンテナ名になるが、すぐにアップグレードに対応できないこともある。

その場合は PARSER セクションにて、正規表現の名前付きキャプチャを使用してコンテナ名を抽出すると、以降のセクションで処理しやすくなる。

> - [Amazon ECS task metadata endpoint version 3 - Amazon Elastic Container Service](https://docs.aws.amazon.com/AmazonECS/latest/developerguide/task-metadata-endpoint-v3.html)

```bash
[PARSER]
    Name      docker-name-parser
    Format    regex
    # 例：/ecs-foo-task-definition-1-bar-123456789
    # 正規表現の名前付きキャプチャを使用する
    Regex     ^\/ecs-.*-(?<container_name>.*)-(.*)$
```

```bash
[SERVICE]
    Parsers_File    parser.conf

[FILTER]
    Name            parser
    Match           *
    Key_Name        container_name
    # 使用するパーサールール
    Parser          docker-name-parser
    # 解析されたキーの元の値を保持するか否か
    Preserve_Key    false
    # 解析されたキー以外を保持するか否か
    Reserve_Data    true
```

PARSER セクションでコンテナ名を抽出したおかげで、STREAM_TASK のログクエリの WHERE 句で指定できるようになる。

```bash
# WHERE句でコンテナ名を指定
[STREAM_TASK]
    Name foo-stream-task
    # SELECT句の結果に、WITH句でfooタグを付与し、fooデータストリームを作成する。
    Exec CREATE STREAM foo WITH (tag='foo') AS SELECT log FROM TAG:'*-firelens-*' WHERE container_name = 'foo';
```

<br>

## 08. 複数行ログの処理

### `parsers_multiline.conf` ファイル

FireLens コンテナで複数行のログを処理したい場合、`parsers_multiline.conf` ファイルで MULTILINE_PARSER を設定する必要がある。

> - [amazon-ecs-firelens-examples/examples/fluent-bit/filter-multiline/README.md at mainline · aws-samples/amazon-ecs-firelens-examples · GitHub](https://github.com/aws-samples/amazon-ecs-firelens-examples/blob/mainline/examples/fluent-bit/filter-multiline/README.md)

### MULTILINE_PARSER セクション

```bash
[MULTILINE_PARSER]
    name          laravel
    type          regex
    flush_timeout 1000
    rule          "start_state"   "/(Dec \d+ \d+\:\d+\:\d+)(.*)/"  "cont"
    rule          "cont"          "/^\s+at.*/"                     "cont"
```

```bash
[SERVICE]
    ...
    parsers_file          /parsers_multiline.conf

[FILTER]
    name                  multiline
    match                 *
    multiline.key_content log
    # ファイルを読み込む。ビルトインパーサ (goなど) を使用することも可能。
    multiline.parser      go, laravel
```

<br>

## 09. ストリーム処理

### `stream_processor.conf` ファイルとは

ログの作成元のコンテナごとに異なる処理を設定したい場合、`stream_processor.conf` ファイルで STREAM_TASK セクションを定義する必要がある。

### STREAM_TASK セクション

FireLens コンテナで処理中のログのタグ名は『`<コンテナ名>-firelens-<Amazon ECSタスクID>`』になっている。

そのため、Stream Processor でログを抽出するためには、クエリで『`FROM TAG:'*-firelens-*'`』を指定する必要がある。

補足として、STREAM_TASK でタグ付けされたログは、INPUT から再び処理し直される。

```bash
# laravelコンテナのログへのタグ付け
[STREAM_TASK]
    Name laravel
    # SELECT句の結果に、WITH句でfooタグを付与し、laravelデータストリームを作成する。
    Exec CREATE STREAM laravel WITH (tag='foo') AS SELECT log FROM TAG:'*-firelens-*' WHERE container_name = 'foo';

# nginxコンテナのログへのタグ付け
[STREAM_TASK]
    Name nginx
    # SELECT句の結果に、WITH句でbarタグを付与し、nginxデータストリームを作成する。
    Exec CREATE STREAM nginx WITH (tag='bar') AS SELECT log FROM TAG:'*-firelens-*' WHERE container_name = 'bar';

# 全てのコンテナのログへのタグ付け
[STREAM_TASK]
    Name containers
    Exec CREATE STREAM container WITH (tag='containers') AS SELECT * FROM TAG:'*-firelens-*';
```

```bash
[SERVICE]
    ...
    Streams_File stream_processor.conf
```

> - [詳解 FireLens – Amazon ECS タスクで高度なログルーティングを実現する機能を深く知る \| Amazon Web Services ブログ](https://aws.amazon.com/jp/blogs/news/under-the-hood-firelens-for-amazon-ecs-tasks/)

<br>
