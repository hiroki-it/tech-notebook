---
title: 【IT技術の知見】AutoScaling
description: AutoScalingの知見を記録しています。
tags:
  - "3大クラウド"
  - "AWS"
  - "AWSリソース"
---

# AutoScaling

## はじめに

本サイトにつきまして、[【IT技術の知見】はじめに - 俺の技術ノート](https://hiroki-it.github.io/tech-notebook/) をご認識のほど宜しくお願いいたします。

<br>

## 01. 概要

AWS ALB を使用して、起動テンプレートを基にした Amazon EC2 の自動水平スケーリングを実行する。

注意点として、オートスケーリングに紐付ける AWS ALB では、ターゲットを登録する必要はなく、起動テンプレートに応じたインスタンスが自動的に登録される。

言い換えると、オートスケーリングにターゲットグループを紐付けて初めて、ターゲットへルーティングできるようになる。

![auto-scaling](https://raw.githubusercontent.com/hiroki-it/tech-notebook-images/master/images/cloud_computing/auto-scaling.png)

> - [エーフロンティア｜EC2 AutoScaling環境を構築しスケールアウト・スケールインの動作を確認する](https://www.a-frontier.jp/technology/aws10/)

<br>

## 02. 仕組み

### AWS リソースの連携例

Amazon CloudWatchのアラームをきっかけに、Amazon EC2 Auto Scalingがインスタンスを起動または終了する。

```mermaid
flowchart LR
    n1("Amazon CloudWatch")
    n2("Amazon EC2 Auto Scaling")
    n3("Amazon EC2")

    n1 <-->|しきい値に応じてスケーリングを開始する| n2
    n2 <-->|インスタンスを起動または終了する| n3
```

## 03. セットアップ

### Terraformによる構築

#### ▼ スケーリンググループ

terraform-aws-modules の Auto Scaling モジュールを使用し、起動テンプレートとスケーリンググループを作成する。

```terraform
module "autoscaling" {
  source  = "terraform-aws-modules/autoscaling/aws"
  version = "9.3.2"

  name                      = "foo-group"
  use_name_prefix           = false
  max_size                  = 5
  min_size                  = 2
  desired_capacity          = 4
  health_check_grace_period = 300
  health_check_type         = "EC2"
  force_delete              = true
  vpc_zone_identifier       = ["subnet-0123456789abcdef0", "subnet-0123456789abcdef1"]
  traffic_source_attachments = {
    alb = {
      traffic_source_identifier = "arn:aws:elasticloadbalancing:ap-northeast-1:123456789012:targetgroup/foo/0123456789abcdef"
      traffic_source_type       = "elbv2"
    }
  }

  launch_template_name            = "foo-instance"
  launch_template_use_name_prefix = false
  iam_instance_profile_name       = "foo-instance-profile"
  # 使用する AMI の ID を指定し、バージョンを固定する
  image_id          = "ami-0123456789abcdef0"
  instance_type     = "m5.2xlarge"
  ebs_optimized     = true
  enable_monitoring = true
  cpu_options = {
    core_count       = 4
    threads_per_core = 2
  }
  block_device_mappings = [{
    device_name = "/dev/sdf"
    ebs = {
      volume_size = 20
    }
  }]
  instance_market_options = {
    market_type = "spot"
  }
  metadata_options = {
    http_endpoint               = "enabled"
    http_tokens                 = "required"
    http_put_response_hop_limit = 1
    instance_metadata_tags      = "enabled"
  }
  network_interfaces = [{
    associate_public_ip_address = true
    security_groups             = ["sg-0123456789abcdef0"]
  }]
  tag_specifications = [{
    resource_type = "instance"
    tags = {
      Name = "foo-instance"
    }
  }]
  instance_name = "foo-instance"
  tags = {
    Service = "foo"
    Env     = "prd"
  }
  timeouts = {
    delete = "15m"
  }
  user_data = base64encode(templatefile(
    "${path.module}/templates/userdata.sh.tpl",
    {}
  ))
}
```

> - [terraform-aws-modules/autoscaling/aws (9.3.2) - Terraform Registry](https://registry.terraform.io/modules/terraform-aws-modules/autoscaling/aws/9.3.2)

#### ▼ アクティビティ通知

```terraform
# アクティビティ通知
resource "aws_autoscaling_notification" "foo" {

  group_names = [
    "bar-group",
    "baz-group",
  ]

  # 通知したいイベントを設定する
  notifications = [
    "autoscaling:EC2_INSTANCE_LAUNCH",
    "autoscaling:EC2_INSTANCE_TERMINATE",
    "autoscaling:EC2_INSTANCE_LAUNCH_ERROR",
    "autoscaling:EC2_INSTANCE_TERMINATE_ERROR",
  ]

  topic_arn = "arn:aws:sns:ap-northeast-1:123456789012:foo-notifications"
}
```

> - [Terraform Registry](https://registry.terraform.io/providers/hashicorp/aws/latest/docs/resources/autoscaling_notification)

<br>

### Auto Scaling グループの初期設定

#### ▼ 設定項目と説明

<table>
  <thead>
    <tr>
      <th>項目</th>
      <th>説明</th>
      <th>補足</th>
    </tr>
  </thead>
  <tbody>
    <tr>
      <td>スケーリンググループ</td>
      <td>スケーリングのグループ構成を定義する。各グループで最大最小必要数を設定できる。</td>
      <td></td>
    </tr>
    <tr>
      <td>起動テンプレート</td>
      <td>スケーリングで起動するインスタンスの詳細 (例：マシンイメージ、インスタンスタイプなど) を設定する。</td>
      <td></td>
    </tr>
    <tr>
      <td>ネットワーク</td>
      <td>いずれの AZ のサブネットでインスタンスを作成するかを設定する。</td>
      <td>選択した AZ の個数よりも少ない個数の Amazon EC2 を作成する場合、作成先の AZ をランダムに選択する。</td>
    </tr>
    <tr>
      <td>ロードバランシング</td>
      <td>オートスケーリングに紐づける AWS ALB を設定する。</td>
      <td></td>
    </tr>
    <tr>
      <td>ヘルスチェック</td>
      <td>ヘルスチェックの実行方法を設定する。</td>
      <td></td>
    </tr>
    <tr>
      <td>スケーリングポリシー</td>
      <td>スケーリングの方法を設定する。</td>
      <td></td>
    </tr>
    <tr>
      <td>アクティビティ通知</td>
      <td>スケーリング時のイベントを SNS に通知するように設定する。</td>
      <td></td>
    </tr>
  </tbody>
</table>

<br>

## 04. スケーリング方式

### シンプルスケーリング

#### ▼ シンプルスケーリングとは

特定のメトリクスに単一の閾値を設定し、それに応じてスケールアウトとスケールインを行う。

<br>

### ステップスケーリング

#### ▼ ステップスケーリングとは

特定のメトリクスに段階的な閾値を設定し、それに応じて段階的にスケールアウトを実行する。

スケールアウトの実行条件となる閾値期間は、Amazon CloudWatch Metrics の連続期間として設定できる。

AWS は、ターゲット追跡スケーリングの使用を推奨している。

CPU 平均使用率に段階的な閾値を設定する。

- `40`%のときに Amazon EC2 が `1` 個スケールアウト
- `70`%のときに Amazon EC2 を `2` 個スケールアウト
- `90`%のときに Amazon EC2 を `3` 個スケールアウト

#### ▼ Amazon ECS の場合

Amazon ECS サービスの CPU 平均使用率やメモリ平均使用率に段階的な閾値を設定し、それに応じて Amazon ECS サービスのタスク数を段階的に増減させる。

> - https://docs.aws.amazon.com/AmazonECS/latest/userguide/service-autoscaling-stepscaling.html

<br>

### ターゲット追跡スケーリング

#### ▼ ターゲット追跡スケーリングとは

特定のメトリクス (CPU 平均使用率やメモリ平均使用率など) のターゲット値を設定する。そして、設定値へ収束するよう、自動的にスケールインとスケールアウトを実行する。

ステップスケーリングとは異なり、スケーリングの実行条件となる閾値期間を設定できない。

- Amazon ECS サービスの Amazon ECS タスク数
- DB クラスターの Amazon Aurora のリードレプリカ数
- Lambda のスクリプト同時実行数

#### ▼ Amazon ECS の場合

ターゲット値の設定に応じて、自動的にスケールアウトやスケールインが起こるシナリオ例を示す。

1. 最小 Amazon ECS タスク数を `2`、必要 Amazon ECS タスク数を `4`、最大数を `6`、CPU 平均使用率を `40`%に設定する例を考える。

2. 平常時、CPU 使用率 `40`%に維持される。

3. リクエストが増加し、CPU 使用率 `55`%に上昇する。

4. Amazon ECS タスク数が `6` 個にスケールアウトし、CPU 使用率 `40`%に維持される。

5. リクエスト数が減少し、CPU 使用率が `20`%に低下する。

6. Amazon ECS タスク数が `2` 個にスケールインし、CPU 使用率 `40`%に維持される。

<table>
  <thead>
<tr>
  <th>設定項目</th>
  <th>説明</th>
  <th>補足</th>
</tr>
  </thead>
  <tbody>
<tr>
  <td>ターゲット追跡スケーリングポリシー</td>
  <td>監視対象のメトリクスがターゲット値を超過しているか否かを基に、Amazon ECS タスク数のスケーリングが実行される。</td>
  <td></td>
</tr>
<tr>
  <td>Amazon ECS サービスメトリクス</td>
  <td>監視対象のメトリクスを設定する。</td>
  <td>『平均 CPU』、『平均メモリ』、『Amazon ECS タスク当たりの AWS ALB からのリクエスト数』を監視できる。SLI に対応する Amazon CloudWatch Metrics も参考にせよ。</td>
</tr>
<tr>
  <td>ターゲット値</td>
  <td>Amazon ECS タスク数のスケーリングが実行される収束値を設定する。</td>
  <td>ターゲット値を超過している場合、Amazon ECS タスク数がスケールアウトされる。反対に、ターゲット値未満 (正確にはターゲット値の <code>90</code>%未満) の場合、Amazon ECS タスク数がスケールインされる。</td>
</tr>
<tr>
  <td>スケールアウトクールダウン期間</td>
  <td>スケールアウトを完了してから、次回のスケールアウトを発動できるまでの時間を設定する。</td>
  <td>・期間を短くし過ぎると、ターゲット値を超過する状態が断続的に続いた場合、余分なスケールアウトが連続して実行されてしまうため注意する。<br>・期間を長く過ぎると、スケールアウトが不十分になり、Amazon ECS の負荷が緩和されないため注意する。</td>
</tr>
<tr>
  <td>スケールインクールダウン期間</td>
  <td>スケールインを完了してから、次回のスケールインを発動できるまでの時間を設定する。</td>
  <td></td>
</tr>
<tr>
  <td>スケールインの無効化</td>
  <td></td>
  <td></td>
</tr>
  </tbody>
</table>

> - [Use a target metric to scale Amazon ECS services - Amazon Elastic Container Service](https://docs.aws.amazon.com/AmazonECS/latest/developerguide/service-autoscaling-targettracking.html)

<br>

### スケーリングなし

#### ▼ スケーリングなしとは

ややわかりにくい機能名であるが、スケジューリングスケーリングと予測スケーリングを指す。

負荷に合わせて動的にスケーリングするのではなく、一定の間隔で規則的にスケーリングする。

> - [AWSのAutoScalingの整理 スケーリングポリシー編 - プログラマでありたい](https://blog.takuros.net/entry/2020/08/11/082712)
> - [Scheduled scaling for Amazon EC2 Auto Scaling - Amazon EC2 Auto Scaling](https://docs.aws.amazon.com/autoscaling/ec2/userguide/ec2-auto-scaling-scheduled-scaling.html)

<br>

## 05. ヘルスチェック

### 仕組み

> - [Health checks for instances in an Auto Scaling group - Amazon EC2 Auto Scaling](https://docs.aws.amazon.com/autoscaling/ec2/userguide/ec2-auto-scaling-health-checks.html)

<br>

### Amazon EC2 ヘルスチェック

Amazon EC2 が自身をヘルスチェックし、異常な Amazon EC2 があれば、必要に応じて Amazon EC2 を作成し直す。

`running` が正常である。

`impaired`、`stopping`、`stopped`、`shutting-down`、`terminated` が異常である。

> - [About the health checks for your Auto Scaling group - Amazon EC2 Auto Scaling](https://docs.aws.amazon.com/autoscaling/ec2/userguide/health-checks-overview.html)

<br>

### ロードバランサー

AWS ALB が Amazon EC2 をヘルスチェックし、異常な Amazon EC2 があれば、必要に応じて Amazon EC2 を作成し直す。

`Healthy` が正常である。

`Unhealthy` が異常である。

> - [About the health checks for your Auto Scaling group - Amazon EC2 Auto Scaling](https://docs.aws.amazon.com/autoscaling/ec2/userguide/health-checks-overview.html)

<br>

### AWS EBS

AWS EBS が自身をヘルスチェックし、異常なボリュームがあれば、必要に応じて Amazon EC2 を作成し直す。

> - [Monitor Auto Scaling instances with impaired Amazon EBS volumes using health checks - Amazon EC2 Auto Scaling](https://docs.aws.amazon.com/autoscaling/ec2/userguide/monitor-and-replace-instances-with-impaired-ebs-volumes.html)

<br>
