---
title: 【IT技術の知見】金銭的コスト最適化
description: 金銭的コスト最適化の知見を記録しています。
tags:
  - "3大クラウド"
  - "AWS"
  - "プラクティス集"
---

# 金銭的コスト最適化

## はじめに

本サイトにつきまして、[【IT技術の知見】はじめに - 俺の技術ノート](https://hiroki-it.github.io/tech-notebook/) をご認識のほど宜しくお願いいたします。

<br>

## 01. 概要

### インプット情報

料金を見積もるとき、以下をインプットとして使用する。

- 顧客の年間の予算額
- SLO (サーバー稼働率、レスポンス速度、秒当たり平均トランザクション数、バックアップ保管期間など)
- 現在の運用料金
- アプリエンジニアの開発生産性
- Web アプリケーションのリソース要求の特徴 (恒常的な要求、瞬間的な要求)
- ビジネスドメインの性質による夜間や土日のトラフィックの増減 (例えば、Chatwork のようなビジネスチャットツールでは、夜間や土日のトラフィックが減る)

> - [目指せCoverage100%! AutoScale環境におけるSavings Plans購入戦略 / JAWS-UG_SRE_Coverage - Speaker Deck](https://speakerdeck.com/taishin/jaws-ug-sre-coverage?slide=8)

<br>

### 金銭的コスト最適化の項目

金銭的コストで最適化できる項目は以下を対象とする。

- スペック
- 時間単価
- 数量
- 月額料金

<br>

### 改善活動

コスト最適化に関する週次ミーティングを設け、コスト可視化ツール (例：Cost Explore、Evidence) のレポートを使用して、現在のコストを確認する。

このとき、必要以上にコストがかかっている AWS リソースを見つければ、次週のミーティングまでに改善する。

<br>

### 効果の大きい AWS リソース

以下の AWS リソースは使用料金が高く、削減効果が大きい。

- Amazon EC2、Amazon EC2 ベースの AWS リソース (例：AWS Fargate)
- Amazon RDS、Amazon RDS ベースの AWS リソース (例：Amazon Aurora)
- AWS ALB

<br>

## 02. 仕組み

### AWS リソースの連携例

AWS Cost and Usage ReportをAmazon S3に出力すると、Amazon Athenaで使用量とコストを集計できる。

```mermaid
flowchart LR
    n1("AWS Billing and Cost Management")
    n2("Amazon S3")
    n3("Amazon Athena")

    n1 <-->|AWS Cost and Usage Report をバケットへ出力する| n2
    n3 <-->|バケット内の使用量とコストのデータをクエリする| n2
```

## 03. セットアップ

### Terraformによる構築

terraform-aws-modules の Auto Scaling モジュールを使用し、平日の日本時間 9 時に起動し、19 時に停止する開発環境を作成する。

AMI とプライベートサブネット、セキュリティグループは既存のものを指定する。

```terraform
module "development_asg" {
  source  = "terraform-aws-modules/autoscaling/aws"
  version = "9.3.2"

  name                = "foo-development"
  image_id            = "ami-0123456789abcdef0"
  instance_type       = "t3.micro"
  vpc_zone_identifier = ["subnet-0123456789abcdef0", "subnet-0123456789abcdef1"]
  security_groups     = ["sg-0123456789abcdef0"]
  min_size            = 0
  max_size            = 1
  desired_capacity    = 0

  schedules = {
    start = {
      min_size         = 1
      max_size         = 1
      desired_capacity = 1
      recurrence       = "0 9 * * 1-5"
      time_zone        = "Asia/Tokyo"
    }
    stop = {
      min_size         = 0
      max_size         = 0
      desired_capacity = 0
      recurrence       = "0 19 * * 1-5"
      time_zone        = "Asia/Tokyo"
    }
  }
}
```

> - [terraform-aws-modules/autoscaling/aws (9.3.2) - Terraform Registry](https://registry.terraform.io/modules/terraform-aws-modules/autoscaling/aws/9.3.2)

<br>

## 04. クオータの管理 (Service Quotas)

### Service Quotast とは

各種 AWS リソースの設定の上限値を上げられる。

> - [What is Service Quotas? - Service Quotas](https://docs.aws.amazon.com/servicequotas/latest/userguide/intro.html)

<br>

### 各種 AWS リソースの上限値

> - [Service endpoints and quotas - AWS General Reference](https://docs.aws.amazon.com/general/latest/gr/aws-service-information.html)

<br>

### 方法

> - [Requesting a quota increase - Service Quotas](https://docs.aws.amazon.com/servicequotas/latest/userguide/request-quota-increase.html)

<br>

## 05. リソース別の料金

### ALB、NLB

#### ▼ ALB

固定費とトラフィック量に応じた料金がかかる。

マイクロサービスアーキテクチャでは、ALB が増えがちであり必要経費であるが、地味に高い。

- 固定費：`0.0243 × 730 = $17.739/月`
- トラフィック量に応じた料金：`0.008 × 730 = $5.84/月`（ここでは少ないトラフィック量を想定）

#### ▼ NLB

固定費とトラフィック量に応じた料金がかかる。

- 固定費：`0.0225 × 730 = $16.425/月`
- トラフィック量に応じた料金：`0.006 × 730 = $4.38/月`（ここでは少ないトラフィック量を想定）

<br>

### CloudFront

#### ▼ フォワーディング

オリジンへのフォワーディング前に、キャッシュを使用してレスポンスを返信できる。

そのため、オリジンでかかる料金を抑えられる。

<br>

### AWS EBS

#### ▼ 料金体系

AWS EBS ボリュームは、ボリュームの使用率に関わらず、最大サイズに基づいて料金が発生する。

また、複数の AWS EBS ボリュームを Amazon EC2 に紐付けている場合は、その合計サイズで料金が発生する。

そのため、必要最低限のサイズを選択するように、過剰なサイズを選択してはいけない。

その他、ボリュームタイプによっては、IOPS やスループットの設定値が課金対象になっている。

汎用 SSD (gp2 タイプ) であれば、AWS EBS ボリュームの最大サイズのみを考慮すればよい。

また、注意点として、リージョンごとに料金体系が異なる。

> - https://aws.amazon.com/jp/premiumsupport/knowledge-center/ebs-volume-charges/
> - [EBS の料金](https://aws.amazon.com/jp/ebs/pricing/)

<br>

### Amazon EC2

#### ▼ 料金体系

使い方に応じた料金体系を選択できる。

レスポンスの返信時に料金が発生する。

<table>
  <thead>
    <tr>
      <th>使い方名</th>
      <th>説明</th>
      <th>補足</th>
    </tr>
  </thead>
  <tbody>
    <tr>
      <td>オンデマンドインスタンス</td>
      <td>Amazon EC2 の使用期間に応じて使用料金を支払う。</td>
      <td>・<a href="https://aws.amazon.com/jp/ec2/pricing/on-demand/">https://aws.amazon.com/jp/ec2/pricing/on-demand/</a></td>
    </tr>
    <tr>
      <td>Savings Plans</td>
      <td></td>
      <td></td>
    </tr>
    <tr>
      <td>リザーブドインスタンス</td>
      <td>Amazon EC2 の一定期間分の使用料金を前払いし、その代わりに安く利用できるようになる。</td>
      <td></td>
    </tr>
    <tr>
      <td>スポットインスタンス</td>
      <td>休止している Amazon EC2 を使用する。格安で使用できる。ただし、スポットインスタンスの絶対数が減少したり、スポットインスタンスの希望ユーザーが増えた場合に、利用を強制的に中断されてしまうことがある。</td>
      <td>・<a href="https://docs.aws.amazon.com/AWSEC2/latest/UserGuide/how-spot-instances-work.html">https://docs.aws.amazon.com/AWSEC2/latest/UserGuide/how-spot-instances-work.html</a></td>
    </tr>
  </tbody>
</table>

> - [What is Amazon EC2? - Amazon Elastic Compute Cloud](https://docs.aws.amazon.com/AWSEC2/latest/UserGuide/concepts.html#ec2-pricing)
> - [AWS OrganizationsとSavings Plansを活用したコスト削減のベストプラクティス - NRIネットコムBlog](https://tech.nri-net.com/entry/2021/04/21/094600)

#### ▼ 実行時間

インスタンスのライフサイクルのフェーズに応じて、料金が発生する。

Amazon EC2 を実行している時間分だけ料金がかかる。

インスタンスを使用せずに配置しているのみであれば、料金はかからない。

<table>
  <thead>
    <tr>
      <th>フェーズ名</th>
      <th>料金発生の有無</th>
      <th>補足</th>
    </tr>
  </thead>
  <tbody>
    <tr>
      <td>pending</td>
      <td>なし</td>
      <td></td>
    </tr>
    <tr>
      <td>running</td>
      <td>あり</td>
      <td></td>
    </tr>
    <tr>
      <td>stopping</td>
      <td>条件付きでなし</td>
      <td>停止準備中の間は料金が発生し、休止準備中の間は発生しない。</td>
    </tr>
    <tr>
      <td>stopped</td>
      <td>なし</td>
      <td></td>
    </tr>
    <tr>
      <td>shutting-down</td>
      <td>なし</td>
      <td></td>
    </tr>
    <tr>
      <td>terminated</td>
      <td>なし</td>
      <td></td>
    </tr>
  </tbody>
</table>

> - [Amazon EC2 instance state changes - Amazon Elastic Compute Cloud](https://docs.aws.amazon.com/AWSEC2/latest/UserGuide/ec2-instance-lifecycle.html)

<br>

### Amazon ECR

#### ▼ 合計サイズ

Amazon ECR に保管したイメージの合計サイズが `500MB` を超えると、請求が発生するため、古いイメージを定期的に削除する必要がある。

<br>

### Fargate

#### ▼ リソースサイズ

Fargate では、Fargate ワーカーNode 内で Pod が使用したリソースサイズによって、料金が決まる。

そのため、冗長化する Pod 数を減らすことにより、料金を抑えられる。

> - [AWS Fargate の料金](https://aws.amazon.com/jp/fargate/pricing/)

バージニア北部の Fargate ワーカーNode 内で、Pod が `10` 個を毎日 `1` 時間稼働させ、Pod が `0.25`vCPU と `1`GiB メモリを使用したとする。

この場合、１ヶ月の請求額は以下のようになる。

```
CPU の月額料金
合計 vCPU 料金 = (ポッド数) × (vCPU 数) × (CPU 秒当たりの料金) × (秒単位の 1 日当たりの CPU 使用時間) × (日数)
合計 vCPU 料金 = 10 × 0.25 × 0.000011244 × 3600 × 30 = 3.04 USD

メモリの月額料金
合計メモリ料金 = (ポッド数) × (メモリGB) × (1 GB 当たりの料金) × (秒単位の 1 日当たりのメモリ使用時間) × (日数)
合計メモリ料金 = 10 × 1 × 0.000001235 × 3600 × 30 = 1.33 USD

Fargate のコンピューティングの月額料金
Fargate のコンピューティングの月額料金 = (CPU 月額料金) + (メモリの月額料金)
Fargate のコンピューティングの月額料金 = 3.04 USD + 1.33 USD = 4.37 USD
```

<br>

### AWS Lambda

#### ▼ 実行時間

関数を実行している時間分だけ料金がかかる。

関数を使用せずに配置しているのみであれば、料金はかからない。

<br>

### RDS

#### ▼ 料金体系の種類

<table>
  <thead>
    <tr>
      <th style="text-align:left">使い方名</th>
      <th>説明</th>
    </tr>
  </thead>
  <tbody>
    <tr>
      <td style="text-align:left">オンデマンドインスタンス</td>
      <td>・<a href="https://docs.aws.amazon.com/AmazonRDS/latest/UserGuide/USER_OnDemandDBInstances.html">https://docs.aws.amazon.com/AmazonRDS/latest/UserGuide/USER_OnDemandDBInstances.html</a></td>
    </tr>
    <tr>
      <td style="text-align:left">リザーブドインスタンス</td>
      <td>RDS インスタンスの一定期間分の使用料金を前払いし、その代わりに安く利用できるようになる。<br>・<a href="https://docs.aws.amazon.com/AmazonRDS/latest/UserGuide/USER_WorkingWithReservedDBInstances.html">https://docs.aws.amazon.com/AmazonRDS/latest/UserGuide/USER_WorkingWithReservedDBInstances.html</a></td>
    </tr>
  </tbody>
</table>

> - [DB instance billing for Amazon RDS - Amazon Relational Database Service](https://docs.aws.amazon.com/AmazonRDS/latest/UserGuide/User_DBInstanceBilling.html)

<br>

### SES

#### ▼ 送受信数

送受信数分だけ料金がかかる。

受信は `1000件/月` まで、送信は `62000/月` まで無料である。

<br>

## 06. リソースの費用削減

### EC2

Auto Scaling グループを使用している場合、予定されたアクションで起動と停止のスケジュールを設定できる。

または、チェンジカレンダーで、タグを使用した起動と停止のスケジュールを設定できる。

<br>

### RDS

チェンジカレンダーで、タグを使用した起動と停止のスケジュールを設定できる。

<br>

### ALB

リスナーを統合する。

<br>
